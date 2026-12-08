-- Public-page reads (preview titles, preview samples, sitemap lastmod).
--
-- NOT run by the app, by CI, or by scripts/run-migration.ts. Run it once,
-- by hand, against the UNPOOLED Neon URL, in psql autocommit (do not wrap
-- this file in BEGIN; CREATE INDEX CONCURRENTLY cannot run inside a
-- transaction):
--
--   psql "$DATABASE_URL_UNPOOLED" -v ON_ERROR_STOP=1 -f scripts/migrate-public-reads.sql
--
-- Why: categoryPreviewTitles / categoryPreviewSamples filter paid,
-- non-retired prompts and ORDER BY sort_key LIMIT 5. prompts_category_sort_idx
-- is (category, is_free, sort_key, id) and does not include `retired`.
-- is_free = false matches almost every one of the ~7.26M rows, so the
-- planner sequential-scans prompts to find the lowest sort keys and the
-- 2.5s statement_timeout cancels it. The sitemap file aggregates
-- max(created_at) across the same table (~28s).
--
-- This file:
--   1. Builds two partial indexes CONCURRENTLY (writes keep running).
--   2. Adds preview_titles, preview_samples, and last_prompt_at on
--      prompt_categories (one row per category, primary-key reads).
--   3. Backfills them. This is the only full pass over prompts.
--   4. Adds statement-level triggers so later ingests keep the columns
--      current without a change to the ingest code.
--
-- Safe to re-run: IF NOT EXISTS, CREATE OR REPLACE, DROP TRIGGER IF EXISTS,
-- and the backfill overwrites with the same values.
--
-- If a previous CREATE INDEX CONCURRENTLY failed, it leaves an INVALID
-- index and IF NOT EXISTS will not rebuild it. Check, drop, and re-run:
--
--   select c.relname, i.indisvalid
--   from pg_index i join pg_class c on c.oid = i.indexrelid
--   where c.relname in ('prompts_paid_preview_idx', 'prompts_category_created_idx');
--   drop index concurrently if exists prompts_paid_preview_idx;
--   drop index concurrently if exists prompts_category_created_idx;
--
-- Before a bulk COPY into prompts, disable the insert trigger or the
-- statement will materialise every copied row:
--
--   alter table prompts disable trigger prompts_public_preview_ins;
--   -- COPY ...
--   alter table prompts enable trigger prompts_public_preview_ins;
--
-- Then re-run just the backfill DO block at the bottom of this file.

set statement_timeout = 0;

create index concurrently if not exists prompts_paid_preview_idx
  on prompts (category, sort_key, id)
  include (title)
  where is_free = false and retired = false;

create index concurrently if not exists prompts_category_created_idx
  on prompts (category, created_at desc)
  where retired = false;

alter table prompt_categories
  add column if not exists preview_titles text[],
  add column if not exists preview_samples jsonb,
  add column if not exists last_prompt_at timestamptz;

-- One category, using the partial indexes above. NULL columns mean
-- "not computed"; an empty array means "computed, nothing to show".
create or replace function refresh_category_preview(cat text)
returns void
language plpgsql
as $$
begin
  update prompt_categories c set
    preview_titles = coalesce((
      select array_agg(s.title order by s.sort_key, s.id)
      from (
        select title, sort_key, id
        from prompts
        where category = cat and is_free = false and retired = false
        order by sort_key, id
        limit 5
      ) s
    ), '{}'),
    preview_samples = coalesce((
      select jsonb_agg(jsonb_build_object('title', s.title, 'text', s.body) order by s.sort_key, s.id)
      from (
        select title, body, sort_key, id
        from prompts
        where category = cat and is_free = false and retired = false and sort_key >= 31
        order by sort_key, id
        limit 3
      ) s
    ), '[]'::jsonb),
    last_prompt_at = (
      select p.created_at
      from prompts p
      where p.category = cat and p.retired = false
      order by p.created_at desc
      limit 1
    )
  where c.slug = cat and c.parent_slug is not null;
end;
$$;

create or replace function prompts_public_preview_on_insert()
returns trigger
language plpgsql
as $$
declare
  cat text;
begin
  -- Newest created_at in this statement only. No read of prompts.
  update prompt_categories c
  set last_prompt_at = greatest(coalesce(c.last_prompt_at, n.lastmod), n.lastmod)
  from (
    select category, max(created_at) as lastmod
    from new_rows
    where retired = false
    group by category
  ) n
  where c.slug = n.category
    and c.parent_slug is not null
    and (c.last_prompt_at is null or c.last_prompt_at < n.lastmod);

  -- Preview rows are the earliest paid prompts (sort_key 26-33). Later
  -- batches only need the lastmod bump above. A category whose columns
  -- are still null is filled on the next insert.
  for cat in
    select distinct nr.category
    from new_rows nr
    join prompt_categories c on c.slug = nr.category and c.parent_slug is not null
    where c.preview_titles is null
      or c.preview_samples is null
      or (nr.is_free = false and nr.retired = false and nr.sort_key <= 40)
  loop
    perform refresh_category_preview(cat);
  end loop;
  return null;
end;
$$;

create or replace function prompts_public_preview_on_update()
returns trigger
language plpgsql
as $$
declare
  cat text;
begin
  -- Recompute lastmod only when the row that held it was retired,
  -- moved, or redated. One index probe per such category.
  for cat in
    select distinct o.category
    from old_rows o
    join new_rows n on n.id = o.id
    join prompt_categories c on c.slug = o.category and c.parent_slug is not null
    where o.created_at is not distinct from c.last_prompt_at
      and (
        n.retired is distinct from o.retired
        or n.created_at is distinct from o.created_at
        or n.category is distinct from o.category
      )
  loop
    update prompt_categories
    set last_prompt_at = (
      select p.created_at
      from prompts p
      where p.category = cat and p.retired = false
      order by p.created_at desc
      limit 1
    )
    where slug = cat and parent_slug is not null;
  end loop;

  for cat in
    select distinct x.category
    from (
      select o.category, o.sort_key, o.title
      from old_rows o
      join new_rows n on n.id = o.id
      where n.retired is distinct from o.retired
        or n.title is distinct from o.title
        or n.body is distinct from o.body
        or n.sort_key is distinct from o.sort_key
        or n.is_free is distinct from o.is_free
        or n.category is distinct from o.category
    ) x
    join prompt_categories c on c.slug = x.category and c.parent_slug is not null
    where x.sort_key <= 40
      or x.title = any(coalesce(c.preview_titles, '{}'))
      or exists (
        select 1
        from jsonb_array_elements(coalesce(c.preview_samples, '[]'::jsonb)) elem
        where elem->>'title' = x.title
      )
  loop
    perform refresh_category_preview(cat);
  end loop;

  for cat in
    select distinct n.category
    from new_rows n
    join old_rows o on o.id = n.id
    join prompt_categories c on c.slug = n.category and c.parent_slug is not null
    where n.category is distinct from o.category
  loop
    perform refresh_category_preview(cat);
  end loop;
  return null;
end;
$$;

create or replace function prompts_public_preview_on_delete()
returns trigger
language plpgsql
as $$
declare
  cat text;
begin
  for cat in
    select distinct o.category
    from old_rows o
    join prompt_categories c on c.slug = o.category and c.parent_slug is not null
    where o.created_at is not distinct from c.last_prompt_at
      or o.sort_key <= 40
      or o.title = any(coalesce(c.preview_titles, '{}'))
      or exists (
        select 1
        from jsonb_array_elements(coalesce(c.preview_samples, '[]'::jsonb)) elem
        where elem->>'title' = o.title
      )
  loop
    perform refresh_category_preview(cat);
  end loop;
  return null;
end;
$$;

drop trigger if exists prompts_public_preview_ins on prompts;
create trigger prompts_public_preview_ins
after insert on prompts
referencing new table as new_rows
for each statement
execute function prompts_public_preview_on_insert();

drop trigger if exists prompts_public_preview_upd on prompts;
create trigger prompts_public_preview_upd
after update on prompts
referencing old table as old_rows new table as new_rows
for each statement
execute function prompts_public_preview_on_update();

drop trigger if exists prompts_public_preview_del on prompts;
create trigger prompts_public_preview_del
after delete on prompts
referencing old table as old_rows
for each statement
execute function prompts_public_preview_on_delete();

-- One-time backfill. Re-runnable. Uses the partial indexes, one category
-- at a time, so it does not hold a sequential scan of prompts open as a
-- single aggregation. Completes in one transaction; if it is cancelled,
-- run this DO block again.
do $$
declare
  r record;
  n int := 0;
begin
  for r in
    select slug from prompt_categories where parent_slug is not null order by slug
  loop
    perform refresh_category_preview(r.slug);
    n := n + 1;
  end loop;
  raise notice 'refreshed % category previews', n;
end $$;

analyze prompt_categories;

do $$
declare
  missing int;
  unfilled int;
begin
  select count(*) into missing
  from (values ('prompts_paid_preview_idx'), ('prompts_category_created_idx')) as v(name)
  where not exists (
    select 1
    from pg_class c
    join pg_index i on i.indexrelid = c.oid
    where c.relname = v.name and i.indisvalid
  );
  if missing > 0 then
    raise exception 'preview indexes missing or INVALID — drop the invalid index and re-run this file';
  end if;

  select count(*) into unfilled
  from prompt_categories
  where parent_slug is not null
    and prompt_count >= 1025
    and free_count >= 25
    and (preview_titles is null or preview_samples is null or last_prompt_at is null);
  if unfilled > 0 then
    raise exception '% complete categories still have null preview columns — re-run the backfill DO block', unfilled;
  end if;
end $$;
