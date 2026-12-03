# Path B — private Vercel Blob upload (enqueue)

## What it is

Path B is how an approved batch gets into `ingest_queue`. Shenick chose
it on 3 Dec 2026 (see `docs/enqueue-path-proposal.md`, "Decision"); Grok
confirmed "B + migration OK" on Issue #15 (comment 7370191460).

Generation stays exactly as it is today: the writer → checker →
approver agent pipeline produces an approved batch with a `batch_id`
UUID, saved locally. Only the delivery step changes: instead of staging
the file locally, the pipeline uploads the batch to a **private Vercel
Blob store**, and a Vercel cron reads the blob, validates it, and writes
it into `ingest_queue`. Nothing is committed to GitHub, and no database
secret leaves Vercel.

## The flow, step by step

1. **Generate + check (unchanged).** The writer → checker → approver
   pipeline produces an approved batch (500–5,000 rows) and a `batch_id`
   UUID, saved locally. Failed batches are parked and rewritten fresh,
   never re-sent under a new `batch_id`.
2. **Upload.** The pipeline wraps the approved batch into one JSON
   envelope (see "The blob file format" below) and uploads it to the
   private Blob store under the `ingest/` prefix, with the file named
   `ingest/<batch_id>.json`. The upload uses `BLOB_READ_WRITE_TOKEN`
   (see "The token" below). Each enqueue run needs Shenick's explicit OK.
3. **Blob-enqueue cron.** Vercel Cron calls `GET /api/cron/blob-enqueue`
   every 10 minutes, but ONLY while a load is scheduled (see "The cron
   entries" below). The route reads the OLDEST blob under `ingest/`,
   validates the envelope, and inserts ONE `ingest_queue` row
   (`batch_id`, `agent_id`, `category`, `rows` as JSONB, status
   `pending`). The insert is idempotent on `batch_id` (`ON CONFLICT DO
   NOTHING`), so a re-read blob is a no-op. After a successful enqueue
   the blob is deleted — the queue row is the record from that point on.
   A blob that fails validation can never be enqueued, so it is deleted
   instead of being retried forever (the pipeline's local batch file is
   the record; the reason is logged).
4. **Drain cron.** Vercel Cron calls `GET /api/cron/ingest` every 10
   minutes while a load is scheduled. It claims ONE pending queue row
   (`FOR UPDATE SKIP LOCKED`) and calls `processBatch` in-process — the
   same gate, idempotency, quota, and advisory-lock semantics as the
   POST route (see `docs/vercel-ingest.md`).
5. **Revalidate.** Neither cron revalidates per batch. Revalidation
   happens once after a load (the daily revalidate), as the refill plan
   already specifies.

## The blob file format (envelope)

One JSON object per file. The metadata travels WITH the rows, so the
cron never has to parse a pathname to know what a batch is.

```json
{
  "batch_id": "00000000-0000-0000-0000-000000000000",
  "agent_id": "refill-day1",
  "category": "gratitude",
  "rows": [
    { "title": "…", "body": "…", "use_case": "…", "sub_topic": "…" }
  ]
}
```

(The `…` values are placeholders showing the shape only — no real prompt
text is in this doc.)

- `batch_id` — a UUID, one per batch, saved by the pipeline. Re-sending
  the same `batch_id` is a no-op (the queue insert and `processBatch`
  are both idempotent on it).
- `agent_id` — a non-empty string identifying the pipeline run that
  produced the batch. It is stored as `source_agent` on the ingested
  prompts.
- `category` — the category slug. It must already exist in
  `prompt_categories` (approved taxonomy, brief section 4); the drain
  step enforces that (`processBatch` rejects an unknown category).
- `rows` — an array of 1–5,000 objects, each `{ title, body, use_case?,
  sub_topic? }`. A row with no title or no body is a bad line and the
  whole blob is rejected. `is_free`, if present, is ignored (the worker
  assigns free/paid from the quota).
- File size — a batch envelope is at most ~2 MB (5,000 rows). The cron
  refuses any blob over 10 MB before reading it.

The upload step wraps the pipeline's JSONL batch into this envelope: read
the JSONL lines into an array, put the array under `rows`, and add the
three metadata fields. The JSONL file itself is never uploaded.

## The token

- `BLOB_READ_WRITE_TOKEN` — a Vercel-managed secret, scoped to storage
  only (not to the database). It is created automatically when the Blob
  store is created and connected to the project, as a project env var
  (production + preview, sensitive).
- The token is read server-side by `lib/blob-ingest.ts` and passed to the
  `@vercel/blob` SDK explicitly. It is never logged, never returned, and
  never written to the repo. If it is unset, the blob-enqueue cron returns
  503 "blob ingest not configured" and enqueues nothing (fail closed).
- The upload step runs outside Vercel (the pipeline), so this token does
  leave Vercel — but it is scoped to storage only. If it leaked, an
  attacker could upload blobs; they could not read the database. It is
  still a secret: it is held by the pipeline only, never pasted in chat,
  code, or GitHub.
- The store is PRIVATE. A private blob is not fetchable via its plain
  URL, so the cron reads it through the SDK's `get(pathname, { access:
  'private' })`, which mints a short-lived signed URL server-side. Do
  not replace that call with a plain fetch of the blob URL.

## Upload script

`scripts/upload-blob-batch.mjs` wraps an approved JSONL batch into the
envelope above and uploads it to the private Blob store with the
@vercel/blob SDK (`put`, private access, no random suffix). It runs
outside Vercel (Node 18+), with the token from the environment:

```sh
BLOB_READ_WRITE_TOKEN=<token> node scripts/upload-blob-batch.mjs \
  --jsonl <approved-batch>.jsonl --category <slug> --agent-id <id> \
  [--batch-id <uuid>]
```

It validates the JSONL (1–5,000 rows, each with a non-empty title and
body), generates a `batch_id` UUID unless `--batch-id` is given, and
uploads to `ingest/<batch_id>.json`. On success it prints only the
`batch_id`, category, row count, and blob pathname. It prints no prompt
text and never prints the token. It exits non-zero if the token is
unset, the JSONL is missing or invalid, or the upload fails.

## The cron entries (only while a load is scheduled)

There is NO standing ingest cron. Both entries are added to `vercel.json`
when Shenick approves a load and removed when the load finishes, so Neon
can scale to zero when no load is running (see `docs/vercel-ingest.md`,
"Neon scale-to-zero"):

```json
{"crons": [
  {"path": "/api/cron/newsletter", "schedule": "30 3 * * 1"},
  {"path": "/api/cron/blob-enqueue", "schedule": "*/10 * * * *"},
  {"path": "/api/cron/ingest", "schedule": "*/10 * * * *"}
]}
```

Both crons are authenticated by `CRON_SECRET` (the same secret the
newsletter cron already uses). The blob-enqueue cron reads one blob per
run; the drain cron processes one queue row per run.

## Costs

Blob is part of the existing Vercel Pro account — no new vendor, no new
paid product. Pro includes per month: 5 GB storage, 100 GB Blob data
transfer, 100,000 simple operations, 10,000 advanced operations. The
whole remaining campaign (~3.65 GB of transfer, 8,900 uploads) fits
inside those allowances by a wide margin, so Blob costs $0 (see
`docs/enqueue-path-proposal.md` for the full estimate). Batches are
deleted from the blob after the queue row is written, so live storage is
only a few batches at a time. If usage ever grew past the included
allowances, stop and post first — do not keep uploading.

## What this does NOT do

- Does not enqueue or ingest any real batch yet — including the 4,928
  refill prompts. Building this code is not an enqueue run; every real
  enqueue run still needs Shenick's explicit OK.
- Does not change the gate (`NEAR_DUPLICATE_JACCARD = 0.5`, exact
  Jaccard on LSH candidates), the threshold, `processBatch` semantics,
  or the queue table.
- Does not set, create, change, read, or overwrite any env var. It only
  reads `BLOB_READ_WRITE_TOKEN` (and the existing `CRON_SECRET`) at
  runtime.
- Does not commit any prompt file to the repo (brief step 0). No prompt
  text appears in this code, its tests, its logs, or its docs — only
  hashes, counts, batch ids, and category slugs.

## Operational steps (before the first real batch)

1. **Create the Blob store.** In the Vercel dashboard: Storage → Create
   Blob Store, access **private**, and connect it to the Vercel project
   that serves aikitstart.com. This creates `BLOB_READ_WRITE_TOKEN` as a
   project env var automatically. (This step needs the Vercel dashboard;
   it cannot be done from the repo. Until the token exists, the
   blob-enqueue cron returns 503.)
2. **Confirm the token exists.** The blob-enqueue cron returns 503
   "blob ingest not configured" until `BLOB_READ_WRITE_TOKEN` is set;
   once it is set, an empty store returns `{ ok: true, processed: 0,
   skipped: "blob-empty" }`.
3. **Upload script.** `scripts/upload-blob-batch.mjs` wraps an approved
   JSONL batch into the envelope above and uploads it to the private
   Blob store with the @vercel/blob SDK (`put`, private access, no
   random suffix), using the token from the environment. It runs outside
   Vercel (see "Upload script" above).
4. **Add the cron entries** to `vercel.json` for the duration of the
   load (see "The cron entries" above); remove them when the load
   finishes.
5. **Tell Grok** when the code is ready for the first upload, and get
   Shenick's OK for that enqueue run.
