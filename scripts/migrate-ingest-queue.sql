-- Ingest queue for the Vercel ingest path (see docs/vercel-ingest.md).
-- ADDITIVE ONLY: one new table + one index. No existing table, column, or
-- index is changed. Safe to run more than once (IF NOT EXISTS).
--
-- This file is NOT applied by the PR that introduces it. Applying it is a
-- database schema change and needs Shenick's separate OK first. Apply it
-- with the unpooled URL (DATABASE_URL_UNPOOLED) via the migrate workflow,
-- the same way the section-1 schema was applied (scripts/run-migration.ts).
--
-- The queue holds approved batches waiting for the Vercel cron
-- (/api/cron/ingest) to drain them. A batch is enqueued by a GitHub Actions
-- run using the existing DATABASE_URL_UNPOOLED repo secret — no
-- INGEST_SECRET is needed to enqueue, and no new workflow is added (the
-- enqueue is a one-off run on a temp branch, the same pattern the
-- section-1 stages used). The cron calls processBatch in-process, so no
-- Bearer token is needed to drain either.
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
