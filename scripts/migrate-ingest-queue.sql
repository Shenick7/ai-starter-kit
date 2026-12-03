-- Ingest queue for the Vercel ingest path (see docs/vercel-ingest.md and
-- docs/path-b-blob.md).
-- ADDITIVE ONLY: one new table + one index. No existing table, column, or
-- index is changed. Safe to run more than once (IF NOT EXISTS).
--
-- APPLIED: this migration ran once on production (3 Dec 2026, run
-- 47057773960) inside a single transaction with lock_timeout. It is kept
-- here as the record of the queue schema; do not run it again unless the
-- table is missing.
--
-- The queue holds approved batches waiting for the Vercel cron
-- (/api/cron/ingest) to drain them. A batch gets into the queue through
-- Path B: the pipeline uploads an approved batch envelope (JSON) to the
-- private Vercel Blob store, and the blob-enqueue cron
-- (/api/cron/blob-enqueue) reads the blob, validates it, and inserts one
-- queue row per batch. No INGEST_SECRET is needed to enqueue, no prompt
-- file is committed to the repo, and no database secret leaves Vercel.
-- (The earlier idea — a GitHub Actions run using DATABASE_URL_UNPOOLED
-- to insert batches — is NOT used: Shenick and Grok rejected it.)
--
-- `rows` is a JSON array of { title, body, use_case?, sub_topic? }.
-- `status`: pending -> processing -> done, or failed after 3 attempts.
-- A row stuck in 'processing' for >15 minutes (cron timeout/crash) is
-- reclaimable by the next cron run. processBatch is idempotent on
-- batch_id, so a reclaimed row that already committed returns its stored
-- result instead of inserting twice.
create table if not exists ingest_queue (
  queue_id uuid primary key default gen_random_uuid(),
  batch_id uuid not null unique,
  agent_id text not null,
  category text not null,
  rows jsonb not null,
  status text not null default 'pending' check (status in ('pending', 'processing', 'done', 'failed')),
  attempts int not null default 0,
  result jsonb,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ingest_queue_pending_idx on ingest_queue (created_at) where status = 'pending';
