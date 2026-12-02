-- Assertions for the section-1 migration test
-- (.github/workflows/test-migration.yml). Run AFTER the indexes stage.
-- Unlike the SELECTs in the workflow, this FAILS (raises) on any mismatch,
-- so CI goes red if a retire never fires or an index is invalid.
-- Expects the seed in scripts/test-migration-seed.sql: 3 retired rows
-- (2 exact-duplicate, 1 template-swap), the free row of the free/paid
-- pair live and the paid row retired.

do $$
declare
  retired_total int;
  exact_count int;
  template_swap_count int;
  free_live boolean;
  paid_retired boolean;
  live_content_dupes int;
  live_skeleton_dupes int;
  rows_without_hash int;
  lsh_rows int;
  idx_count int;
  invalid_idx int;
begin
  select count(*) into retired_total from prompts where retired;
  if retired_total <> 3 then
    raise exception 'expected 3 retired rows, got %', retired_total;
  end if;

  select count(*) into exact_count from prompts
    where retired_reason like 'exact-duplicate of %';
  if exact_count <> 2 then
    raise exception 'expected 2 exact-duplicate retires, got %', exact_count;
  end if;

  select count(*) into template_swap_count from prompts
    where retired_reason like 'template-swap of %';
  if template_swap_count <> 1 then
    raise exception 'expected exactly 1 template-swap retire, got %', template_swap_count;
  end if;

  -- Keeper rule: the free row of the free/paid pair stays live.
  select (not retired) into free_live from prompts where public_id = 'test-category-2-0101';
  if free_live is distinct from true then
    raise exception 'free row test-category-2-0101 must stay live';
  end if;
  select retired into paid_retired from prompts where public_id = 'test-category-2-0102';
  if paid_retired is distinct from true then
    raise exception 'paid row test-category-2-0102 must be retired';
  end if;

  select count(*) into live_content_dupes from (
    select content_hash from prompts where not retired and content_hash is not null
    group by content_hash having count(*) > 1
  ) t;
  if live_content_dupes <> 0 then
    raise exception 'expected 0 live content duplicates, got %', live_content_dupes;
  end if;

  select count(*) into live_skeleton_dupes from (
    select skeleton_hash from prompts where not retired and skeleton_hash is not null
    group by skeleton_hash having count(*) > 1
  ) t;
  if live_skeleton_dupes <> 0 then
    raise exception 'expected 0 live skeleton duplicates, got %', live_skeleton_dupes;
  end if;

  select count(*) into rows_without_hash from prompts
    where not retired and content_hash is null;
  if rows_without_hash <> 0 then
    raise exception 'expected 0 live rows without a hash, got %', rows_without_hash;
  end if;

  select count(*) into lsh_rows from prompt_lsh;
  if lsh_rows = 0 then
    raise exception 'expected prompt_lsh to hold bands for the live rows, got 0';
  end if;

  select count(*) into idx_count from pg_class
    where relname in ('prompts_content_hash_uq', 'prompts_skeleton_hash_uq', 'prompt_lsh_lookup');
  if idx_count <> 3 then
    raise exception 'expected all 3 section-1 indexes to exist, found %', idx_count;
  end if;

  select count(*) into invalid_idx
    from pg_index i join pg_class c on c.oid = i.indexrelid
    where c.relname in ('prompts_content_hash_uq', 'prompts_skeleton_hash_uq', 'prompt_lsh_lookup')
      and not i.indisvalid;
  if invalid_idx <> 0 then
    raise exception 'expected all 3 section-1 indexes valid, % are INVALID', invalid_idx;
  end if;

  raise notice 'migration verify OK: 3 retired (2 exact, 1 template-swap), free row live, 0 live dupes, 3 indexes valid, % LSH rows', lsh_rows;
end $$;
