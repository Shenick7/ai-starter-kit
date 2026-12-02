# Ingest on Vercel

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
2. **Enqueue — PROPOSAL ONLY, not built yet.** How an approved batch
   gets into `ingest_queue` is still to be decided, and Shenick chooses
   the path. The earlier idea (a GitHub Actions run using
   `DATABASE_URL_UNPOOLED` to insert the batch) is NOT used: it would
   run SQL from a workflow using a database secret, let anyone with push
   access write to the queue (bypassing the ingest secret and the gate),
   and it is the wrong place for prompt batches (the brief's step 0
   forbids committing prompt files to the repo). Two candidate paths,
   neither built yet:
   - **(A) Generation inside Vercel.** The prompt generation itself
     runs as a Vercel function/cron (calling an LLM API with a key
     stored in Vercel env vars), and the function writes approved
     batches straight into `ingest_queue` in-process. Nothing leaves
     Vercel, nothing is committed to GitHub, and no database secret is
     involved. Needs: an LLM API key in Vercel (a new env var) and a
     decision on the LLM cost — both need Shenick's OK.
   - **(B) Private Vercel Blob upload.** The refill pipeline uploads
     the approved batch (JSONL) to a private Vercel Blob store, and the
     cron reads the blob, validates it, and enqueues it (or processes it
     directly through `processBatch`). Nothing is committed to GitHub,
     and no database secret leaves Vercel. Needs: a Blob store and an
     upload token (a new Vercel-managed secret, scoped to storage, not
     to the database) — both need Shenick's OK, and Blob usage is
     billed, so the cost needs his OK too.
   Each enqueue run needs Shenick's explicit OK, and he chooses the
   path. Until he does, the queue stays empty and the cron drains
   nothing.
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

## The queue table (schema change — needs a separate OK)

`scripts/migrate-ingest-queue.sql` adds ONE table (`ingest_queue`) and
ONE partial index. It changes no existing table, column, or index, and is
safe to run more than once (`IF NOT EXISTS`). **This PR does not apply
it.** Applying it is a database schema change and needs Shenick's separate
OK first; it is applied with the unpooled URL via the migrate workflow,
the same way the section-1 schema was applied. Until it is applied, the
cron returns 503 "ingest queue not configured" and drains nothing, and
the POST route still works (it does not need the queue table).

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

Vercel caps a function's request body at about 4.5 MB, so a 20 MB limit
on the route could never be reached — a large batch would get a platform
413 before the route runs. The POST route therefore enforces a 4 MB body
limit. A safe batch size for the POST path is 2,000 rows or fewer: a
5,000-row batch of max-size prompts is about 2.5–3 MB, which fits, but
2,000 rows leaves ample headroom. The queue/cron path has no HTTP body
limit (rows are stored as JSONB in the database), so it can take the
full 5,000 rows per batch.

## Serverless constraints

- **Timeout (`maxDuration = 60`).** Both the route and the cron set
  `maxDuration = 60` (Vercel Pro allows up to 300). One batch is one
  transaction and fits comfortably in 60s. If an invocation times out,
  the caller (or the next cron run) retries with the SAME `batch_id`;
  idempotency makes the retry safe.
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
## The 0.5 threshold gate (must be satisfied before any real batch)

The near-duplicate threshold (`NEAR_DUPLICATE_JACCARD = 0.5` in
`lib/ingest.ts`) MUST be validated on 200 hand-labelled pairs and the
result posted before any real batch runs through either path, and the
threshold must never be raised above 0.7. This PR does not run a real
batch, so the gate is not satisfied by merging it — the validation result
is posted separately, and the first real batch waits for it.

## What this PR does NOT do

- Does not set, create, change, read, or overwrite any env var
  (`INGEST_SECRET`, `REVALIDATE_SECRET`, and `CRON_SECRET` are all used
  as they already exist in Vercel).
- Does not create a new secret, workflow, or paid service, and adds no
  standing cron entry (the ingest cron entry is added to `vercel.json`
  only when a load is scheduled, then removed — see "Neon
  scale-to-zero").
- Does not build the enqueue path. The two candidate paths (generation
  inside Vercel, private Vercel Blob upload) are a proposal only, for
  Shenick to choose; each enqueue run needs his explicit OK.
- Does not write to the database (the queue migration file is included
  but NOT applied) and does not run the refill.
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
