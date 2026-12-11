# Ingest on Vercel

Path B (the Blob enqueue) is built separately — see
`docs/path-b-blob.md` for the blob flow. This doc covers the POST route
and the drain cron; the queue table is applied (3 Dec 2026) and the
0.5 threshold gate is closed (PR #29).

## Why

The refill was blocked because the ingest worker (`scripts/ingest-worker.ts`)
is a standalone Node.js server that is NOT run by Vercel, and it needs
`INGEST_SECRET` in its own environment. `INGEST_SECRET` exists only as a
Vercel env var (production + preview, sensitive). Nobody outside Vercel
knows its value, and it must not be recreated, overwritten, or read out.
So the worker cannot run anywhere, and no outside caller can send a valid
Bearer token to it either. Both sides of the secret were blocked.

This PR moves the ingest onto Vercel, where the secret already lives.

## The two paths

### 1. POST /api/ingest — for a caller that knows the token

`app/api/ingest/route.ts`. A caller that knows `INGEST_SECRET` posts a
JSONL batch with `Authorization: Bearer $INGEST_SECRET` plus the
`X-Batch-Id` (UUID), `X-Agent-Id`, and `X-Category` headers, exactly as
the standalone worker accepted. The route reads
`process.env.INGEST_SECRET` server-side and compares the Bearer token with
a timing-safe compare (`secretMatches` in `lib/ingest-core.ts`, the same
function the worker used). If the env var is unset, EVERY request is
rejected with 401 (fail closed). The secret is never logged or returned.

The route calls `processBatch` from `lib/ingest-core.ts`, whose body is a
verbatim copy of the worker's `processBatch` (verified by diff). The gate,
idempotency, quota, advisory lock, and `ON CONFLICT` semantics are
therefore IDENTICAL to the standalone worker: quality floor, content-hash
and skeleton-hash checks, MinHash/LSH near-duplicate rejection at Jaccard
0.5, one category leased to one agent at a time
(`pg_advisory_xact_lock`), sort numbers from `category_quota.next_n`,
`ON CONFLICT (content_hash) DO NOTHING`, and the `ingest_batches` row
written inside the same transaction so a re-sent `batch_id` returns the
stored result. The result shape is the same as the worker's
(`batch_id`, `received`, `accepted`, `rejected`, `rejectedSamples`).

### 2. Queue + Vercel Cron — for the refill, which has no token

The refill pipeline cannot use path 1: nobody outside Vercel knows the
token. So the refill submits batches through the queue, and Vercel drains
them server-side with no token involved at any point:

1. **Generate + check.** The writer → checker → approver pipeline
   produces an approved batch (JSONL, 500–5,000 rows) and a `batch_id`
   UUID, saved locally. Failed batches are parked and rewritten fresh,
   never re-sent under a new `batch_id`.
2. **Enqueue — Path B (private Vercel Blob upload), built.** Shenick
   chose Path B (3 Dec 2026); see `docs/path-b-blob.md` for the full
   flow. The pipeline uploads an approved batch envelope (one JSON
   object: `batch_id`, `agent_id`, `category`, `rows`) to the private
   Vercel Blob store, and the blob-enqueue cron (`GET
   /api/cron/blob-enqueue`, every 10 minutes while a load is scheduled)
   reads the oldest blob, validates the envelope, and inserts one
   `ingest_queue` row (idempotent on `batch_id`), then deletes the blob.
   Nothing is committed to GitHub, and no database secret leaves Vercel.
   The earlier idea (a GitHub Actions run using `DATABASE_URL_UNPOOLED`
   to insert the batch) is NOT used: it would run SQL from a workflow
   using a database secret, let anyone with push access write to the
   queue (bypassing the ingest secret and the gate), and it is the wrong
   place for prompt batches (the brief's step 0 forbids committing prompt
   files to the repo). Each enqueue run still needs Shenick's explicit OK.
3. **Drain — only while a load is scheduled.** Vercel Cron calls
   `GET /api/cron/ingest` every 10 minutes, but ONLY while a load is
   scheduled: the cron entry is added to `vercel.json` when Shenick
   approves a load and removed when the load finishes (see "Neon
   scale-to-zero" below). While it is enabled, the route claims ONE
   pending row (`FOR UPDATE SKIP LOCKED`, so overlapping invocations
   never claim the same row) and calls `processBatch` IN-PROCESS — the
   same function the route uses. No Bearer token is sent or checked on
   this path; the cron itself is authenticated by `CRON_SECRET` (see
   below).
4. **Record.** On success the queue row is marked `done` with the
   `BatchResult` stored in `result`. On failure the row goes back to
   `pending` (attempts incremented) for the next run, or to `failed`
   after 3 attempts for a human to inspect. A row stuck in `processing`
   for more than 15 minutes (a timeout or crash) is reclaimable by the
   next run; `processBatch` is idempotent on `batch_id`, so a reclaimed
   row that already committed returns its stored result instead of
   inserting twice.
5. **Revalidate.** The cron does NOT revalidate per batch. Revalidation
   happens once after a load (the daily revalidate), as the refill plan
   already specifies.

## The queue table

`scripts/migrate-ingest-queue.sql` adds ONE table (`ingest_queue`) and
ONE partial index. It changes no existing table, column, or index, and is
safe to run more than once (`IF NOT EXISTS`). **Applied 3 Dec 2026**
(run 47057773960, inside a single transaction with `lock_timeout`). The
cron no longer returns 503 for a missing queue table; the POST route
still works and does not need the queue table.

## Auth

- `INGEST_SECRET` — read server-side by the POST route only. Timing-safe
  compare, fail closed when unset. The value is never read, recreated,
  overwritten, or pasted anywhere by this PR.
- `CRON_SECRET` — the ingest cron reuses the SAME secret the newsletter
  cron already uses, so no new env var is needed. Vercel Cron sends
  `Authorization: Bearer $CRON_SECRET` automatically. The cron route
  returns 503 when `CRON_SECRET` is unset and 401 on a mismatch (fail
  closed, the same pattern as `app/api/cron/newsletter/route.ts`).

## Neon scale-to-zero

Neon scales its compute to zero after a few minutes with no queries, so
an idle site costs nothing for compute. A standing cron that hits the
database every 10 minutes — even when the queue is empty, and even
before the queue migration is applied (when the claim query fails and the
route returns 503) — would wake Neon every 10 minutes and stop it from
scaling to zero, costing compute hours for nothing.

So there is NO standing ingest cron in this PR: `vercel.json` is
unchanged (only the newsletter cron). The `/api/cron/ingest` route exists
in the code, but Vercel never invokes it until the cron entry is added.
When Shenick approves a load, the entry
`{"path": "/api/cron/ingest", "schedule": "*/10 * * * *"}` is added to
`vercel.json` (a small deploy) for the duration of the load, and removed
when the load finishes. Neon is only woken while a load is actually
running. The alternative — a standing hourly cron — was not chosen,
because an hourly database hit still wakes Neon every hour and prevents
a full scale-to-zero.

## Fixed worker pool (brief section 1a)

The brief says a small fixed pool of 2–4 workers is the only thing that
talks to Neon. The cron path respects that: it processes ONE batch per
invocation, and `FOR UPDATE SKIP LOCKED` means overlapping invocations
never process the same row, so at most one cron batch is being ingested
at a time. The POST route is used by ONE caller only, in sequence (a
single operator submitting one batch at a time) — it is not a
multi-caller endpoint, so it never runs concurrently. Together, concurrent
ingest workers stay at or below the cap (in practice: at most 1 via the
cron plus at most 1 sequential POST caller). The in-memory per-agent rate
limit (5/min) and queue-depth guard (max 10) are per warm instance and
are a backstop only; the database-side guards (advisory lock, quota,
idempotency, `ON CONFLICT`) are what actually prevent overshoot. If a
second POST caller is ever added, a database-backed concurrency cap must
be implemented first.

## Request body limit

Vercel caps a function's request body at about 4.5 MB, so a large batch
would get a platform 413 before the route runs. The POST route therefore
enforces a 4 MB body limit. A safe batch size for the POST path is 2,000
rows or fewer. The queue/cron path has no HTTP body limit (rows are
stored as JSONB in the database), so it can take the full 5,000 rows per
batch.

## Serverless constraints

- **Timeout.** The POST route sets `maxDuration = 60`. The ingest cron
  sets `maxDuration = 300` (Vercel Pro allows up to 300) so a category
  swap can use its 120s `statement_timeout` and still return. A normal
  batch keeps a 20s `statement_timeout` inside its transaction. If an
  invocation times out, the caller (or the next cron run) retries with
  the SAME `batch_id`; a swap retries with the SAME `replace_run_id`.
  Idempotency makes either retry safe.
- **Connections.** Both use the app's pooled client (`lib/db.ts sql()`),
  which prefers the pooled `DATABASE_URL` (host contains "pooler"), caps
  at `PG_MAX` (default 3) connections per instance, sets
  `idle_timeout: 20`, and uses `prepare: false` for PgBouncer. One batch
  holds ONE connection for its transaction. The ingest brief caps ingest
  at 8 connections, far below half of Neon's 901 — the route and the cron
  stay well inside it. The unpooled URL is NOT used by either path
  (it is only used by the migration and by the enqueue Actions run).
- **Advisory lock + PgBouncer.** `processBatch` uses
  `pg_advisory_xact_lock`, which is transaction-scoped, so it works
  through PgBouncer in transaction mode (the lock is released when the
  transaction ends, which is exactly the lease the brief wants).
## The 0.5 threshold gate (closed)

The near-duplicate gate is exact Jaccard >= 0.5 on the 5-word skeleton
shingle sets, computed only for pairs that share an LSH band
(`NEAR_DUPLICATE_JACCARD = 0.5` in `lib/ingest.ts`; adopted 3 Dec 2026
per Grok's decision on Issue #15 comment 7366419012, implemented in
PR #29). The threshold must never be raised above 0.7. No real batch
has run through either path yet — the first real batch still needs
Shenick's OK per enqueue run.

## What this PR does NOT do

- Does not set, create, change, read, or overwrite any env var
  (`INGEST_SECRET`, `REVALIDATE_SECRET`, and `CRON_SECRET` are all used
  as they already exist in Vercel).
- Does not create a new secret, workflow, or paid service, and adds no
  standing cron entry (the ingest cron entry is added to `vercel.json`
  only when a load is scheduled, then removed — see "Neon
  scale-to-zero").
- Does not build the enqueue path — now built separately as Path B
  (private Vercel Blob upload, see `docs/path-b-blob.md`). Each enqueue
  run still needs Shenick's explicit OK.
- Does not write to the database (the queue migration file is included
  but NOT applied by this PR — it was applied separately on 3 Dec 2026)
  and does not run the refill.
- Does not delete or change `scripts/ingest-worker.ts`. It is the legacy
  standalone path and stays as-is. That means there are now TWO copies of
  `processBatch` (this PR's `lib/ingest-core.ts` and the worker's own);
  they are identical except for the one line inside `processBatch` that
  passes the `sql` client through to `requireKnownCategory`, and must be
  kept in sync until a follow-up PR (needs Shenick's OK) rewires the
  worker to import `lib/ingest-core.ts`. Do not change the gate in one
  place without changing it in the other.
- Does not call the revalidate endpoint per batch, and does not touch the
  refill, PR #23, or any GAI PR.
