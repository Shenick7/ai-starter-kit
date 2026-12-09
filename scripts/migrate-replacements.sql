-- Replacement staging for in-place category swaps.
--
-- MANUAL. Run this yourself against the database you intend to change,
-- with the unpooled URL (DATABASE_URL_UNPOOLED). The app never runs this
-- file. Do not run it from a cron, a build, or an automated migrate step.
--
-- With SWAP_ENABLED unset the app does not read or write these tables, so
-- production keeps working before this file is applied.
--
-- Idempotent. CREATE INDEX CONCURRENTLY cannot run inside a transaction
-- block: run the file with psql -f (autocommit), not inside BEGIN/COMMIT.
-- If a CONCURRENTLY index is left INVALID, drop that index and run this
-- file again.
--
-- Nothing here alters prompts, prompt_categories, category_quota,
-- prompt_lsh, or ingest_queue. Staging rows live only in the tables below
-- until a swap (flag on, staged set complete, quality check passed) retires
-- the live rows and inserts the staged ones in one transaction.

create table if not exists prompt_replacement_runs (
  replace_run_id uuid primary key,
  category text not null,
  status text not null default 'staging',
  accepted integer not null default 0,
  free_count integer not null default 0,
  target_count integer not null default 1025,
  target_free integer not null default 25,
  quality jsonb,
  fail_reasons jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  swapped_at timestamptz,
  constraint prompt_replacement_runs_status_chk
    check (status in ('staging', 'swapped', 'failed'))
);

-- One open run per category. A failed or swapped run does not block the next.
create unique index concurrently if not exists prompt_replacement_runs_one_staging_idx
  on prompt_replacement_runs (category)
  where status = 'staging';

create index concurrently if not exists prompt_replacement_runs_category_idx
  on prompt_replacement_runs (category, updated_at desc);

create table if not exists prompt_replacements (
  id bigint generated always as identity primary key,
  replace_run_id uuid not null,
  category text not null,
  batch_id uuid not null,
  title text not null,
  body text not null,
  use_case text,
  sub_topic text,
  is_free boolean not null,
  content_hash bytea not null,
  skeleton_hash bytea not null,
  minhash bigint[],
  source_agent text,
  created_at timestamptz not null default now()
);

-- Exact-content and skeleton uniqueness inside one staged run.
-- The library checks are separate; these indexes never touch prompts.
create unique index concurrently if not exists prompt_replacements_run_content_uq
  on prompt_replacements (replace_run_id, content_hash);

create unique index concurrently if not exists prompt_replacements_run_skeleton_uq
  on prompt_replacements (replace_run_id, skeleton_hash);

create index concurrently if not exists prompt_replacements_run_idx
  on prompt_replacements (replace_run_id, is_free, id);

-- Idempotency for a replace batch. A retry of the same batch_id does not
-- insert the rows again. This is not ingest_batches, so a replace batch
-- cannot be mistaken for a finished normal ingest.
create table if not exists prompt_replacement_batches (
  batch_id uuid primary key,
  replace_run_id uuid not null,
  category text not null,
  received integer not null,
  accepted integer not null,
  rejected jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index concurrently if not exists prompt_replacement_batches_run_idx
  on prompt_replacement_batches (replace_run_id);
