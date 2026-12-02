-- Section 1 migration, stage 1: additive columns and new tables.
-- Run BEFORE the backfill (scripts/backfill-hashes.ts) and BEFORE the
-- unique indexes (scripts/migrate-section-1-indexes.sql).
-- Run with the unpooled URL (DATABASE_URL_UNPOOLED) via
-- scripts/run-migration.ts --stage schema. Safe to run more than once
-- (IF NOT EXISTS). No existing column, table, or index is changed.
-- Live schema read 2 Dec 2026 (run 46897081057): prompts has 9 columns
-- (id, public_id, category, title, body, use_case, is_free, sort_key,
-- search_vector); none of the section-1 columns or tables exist yet.

alter table prompts
  add column if not exists content_hash bytea,
  add column if not exists skeleton_hash bytea,
  add column if not exists minhash bigint[],
  add column if not exists source_agent text,
  add column if not exists batch_id uuid,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists retired boolean not null default false,
  add column if not exists retired_reason text,
  add column if not exists retired_at timestamptz;

create table if not exists prompt_lsh (
  band smallint not null,
  bucket bigint not null,
  prompt_id bigint not null
);

create table if not exists ingest_batches (
  batch_id uuid primary key,
  agent_id text not null,
  category text not null,
  received int not null,
  accepted int not null default 0,
  rejected jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists category_quota (
  category text primary key,
  target_free int not null default 25,
  target_paid int not null default 1000,
  next_n int not null default 1
);

create table if not exists snapshots (
  day date primary key,
  total bigint not null,
  unique_count bigint not null,
  retired_count bigint not null,
  manifest_root_sha256 text not null,
  created_at timestamptz not null default now()
);
