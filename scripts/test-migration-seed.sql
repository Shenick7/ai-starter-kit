-- Seed a THROWAWAY Postgres for the section-1 migration test
-- (.github/workflows/test-migration.yml). NOT the live database.
-- Creates the PRE-migration schema (prompts without the section-1 columns,
-- prompt_categories, prompt_stats) and ~300 rows, including:
--   - an exact duplicate pair (same body, different ids);
--   - a template-swap pair (same skeleton, different [slot] values);
--   - a free/paid exact-duplicate pair (free sort_key 1 vs paid sort_key 26
--     with the same body), so the retire keeper rule (prefer free) is tested.
-- The migration then runs schema -> backfill -> retire -> indexes on this
-- database, and the workflow verifies the result.

create table if not exists prompts (
  id bigint generated always as identity primary key,
  public_id text unique not null,
  category text not null,
  title text not null,
  body text not null,
  use_case text not null default '',
  is_free boolean not null default false,
  sort_key integer not null,
  search_vector tsvector
);

create table if not exists prompt_categories (
  slug text primary key,
  name text not null,
  parent_slug text,
  emoji text not null default '',
  blurb text not null default '',
  caption text not null default '',
  prompt_count integer not null default 0,
  free_count integer not null default 0,
  sort_order integer not null default 0,
  search_vector tsvector
);

create table if not exists prompt_stats (
  id integer primary key,
  total_count bigint not null default 0,
  free_count bigint not null default 0,
  updated_at timestamptz not null default now()
);

insert into prompt_categories (slug, name, parent_slug, emoji, blurb, sort_order) values
  ('test-category', 'Test Category', 'create', '🧪', 'Test category for the migration test.', 1),
  ('test-category-2', 'Test Category 2', 'create', '🧪', 'Second test category.', 2),
  ('test-category-3', 'Test Category 3', 'create', '🧪', 'Empty category the worker test ingests one row into.', 3)
on conflict (slug) do nothing;

-- 300 generated rows across the two categories. Bodies are long enough to
-- pass the quality floor (25-60 words) and genuinely distinct: each row
-- uses a different (verb, topic) word pair, so no two generated rows share
-- a skeleton (the skeleton replaces digits with #, so varying only the
-- number would make all of them template-swaps of each other).
insert into prompts (public_id, category, title, body, use_case, is_free, sort_key)
select
  'test-category-' || lpad(g::text, 4, '0'),
  'test-category',
  'Test prompt number ' || g || ' for the migration test run',
  'Write a clear step by step plan to ' || v || ' a ' || t || ' for a complete beginner. '
    || 'Cover what to prepare first, the exact order of the steps, how long each step takes, '
    || 'and the one common mistake to avoid. Keep the answer short, practical and easy to follow '
    || 'for someone who has never done this before.',
  'testing',
  g <= 25,
  g
from generate_series(1, 200) g
cross join lateral (
  select
    (array['plan','organise','write','design','prepare','review','build','create','draft','schedule'])[(g % 10) + 1] as v,
    (array['garden','kitchen','trip','budget','party','wedding','move','study','workout','event','website','resume','meal','picnic','office','class','project','habit','routine','playlist'])[((g / 10) % 20) + 1] as t
) w
on conflict (public_id) do nothing;

insert into prompts (public_id, category, title, body, use_case, is_free, sort_key)
select
  'test-category-2-' || lpad(g::text, 4, '0'),
  'test-category-2',
  'Second category prompt number ' || g || ' for the migration test run',
  'Explain how to ' || v || ' the ' || t || ' in simple words for a complete beginner. '
    || 'Cover what it means, why it matters, a small example, and what to do first. '
    || 'Keep the answer short, clear and easy to follow for someone who has never done this before.',
  'testing',
  g <= 25,
  g
from generate_series(1, 100) g
cross join lateral (
  select
    (array['explain','describe','summarise','compare','outline','introduce','clarify','define','illustrate','discuss'])[(g % 10) + 1] as v,
    (array['photos','rivers','trains','markets','festivals','recipes','languages','seasons','tools','stories'])[((g / 10) % 10) + 1] as t
) w
on conflict (public_id) do nothing;

-- Exact duplicate pair: same body, different public_id. The retire stage
-- must keep one and retire the other as 'exact-duplicate of <keeper>'.
insert into prompts (public_id, category, title, body, use_case, is_free, sort_key) values
  ('test-category-0201', 'test-category', 'Exact duplicate A for the migration test run',
   'Write a clear step by step plan for the exact duplicate test case in the test category. '
   || 'Cover what to prepare first, the exact order of the steps, how long each step takes, '
   || 'and the one common mistake to avoid. Keep the answer short, practical and easy to follow '
   || 'for a complete beginner who has never done this before.',
   'testing', false, 201),
  ('test-category-0202', 'test-category', 'Exact duplicate B for the migration test run',
   'Write a clear step by step plan for the exact duplicate test case in the test category. '
   || 'Cover what to prepare first, the exact order of the steps, how long each step takes, '
   || 'and the one common mistake to avoid. Keep the answer short, practical and easy to follow '
   || 'for a complete beginner who has never done this before.',
   'testing', false, 202)
on conflict (public_id) do nothing;

-- Template-swap pair: same skeleton, different [slot] values. The retire
-- stage must keep one and retire the other as 'template-swap of <keeper>'.
-- The two bodies differ ONLY inside [ ] slots (and digits): the words
-- outside the slots are identical, so the skeleton_hash matches. (A word
-- changed outside a slot, e.g. "guests" vs "people", is a near-duplicate,
-- not a template-swap.)
insert into prompts (public_id, category, title, body, use_case, is_free, sort_key) values
  ('test-category-0203', 'test-category', 'Template swap A for the migration test run',
   'Give me a ready to use checklist for planning a [birthday party] for [20] guests. '
   || 'Group the items into before, during and after, say what I need ready first, '
   || 'and add one tip to avoid the most common beginner mistake. Keep it short and practical.',
   'testing', false, 203),
  ('test-category-0204', 'test-category', 'Template swap B for the migration test run',
   'Give me a ready to use checklist for planning a [wedding] for [50] guests. '
   || 'Group the items into before, during and after, say what I need ready first, '
   || 'and add one tip to avoid the most common beginner mistake. Keep it short and practical.',
   'testing', false, 204)
on conflict (public_id) do nothing;

-- Free/paid exact-duplicate pair: the free one (sort_key 1) and a paid one
-- (sort_key 26) share a body. The retire keeper rule prefers free, so the
-- paid row must be the one retired, not the free row.
insert into prompts (public_id, category, title, body, use_case, is_free, sort_key) values
  ('test-category-2-0101', 'test-category-2', 'Free paid duplicate free row for the migration test',
   'Draft a short professional email for requesting a [document] from the [office] office. '
   || 'Include a clear subject line, a polite opening, the exact request, and a thank you. '
   || 'Keep it under 150 words and easy to copy and send today.',
   'testing', true, 1),
  ('test-category-2-0102', 'test-category-2', 'Free paid duplicate paid row for the migration test',
   'Draft a short professional email for requesting a [document] from the [office] office. '
   || 'Include a clear subject line, a polite opening, the exact request, and a thank you. '
   || 'Keep it under 150 words and easy to copy and send today.',
   'testing', false, 26)
on conflict (public_id) do nothing;

insert into prompt_stats (id, total_count, free_count) values (1, 0, 0)
on conflict (id) do nothing;
