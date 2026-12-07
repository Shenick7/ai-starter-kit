// Ingest queue drain. Called by Vercel Cron every minute WHILE A LOAD
// IS SCHEDULED — the cron entry is added to vercel.json when Shenick
// approves a load and removed when the load finishes, so Neon can scale to
// zero when no load is running (see docs/vercel-ingest.md, "Neon
// scale-to-zero"). It can also be triggered manually with
// curl -H "Authorization: Bearer $CRON_SECRET" https://aikitstart.com/api/cron/ingest
//
// This is the server-side path that lets the refill submit batches WITHOUT
// knowing INGEST_SECRET (nobody outside Vercel knows the value). The
// refill enqueues an approved batch into the ingest_queue table through
// Path B (the pipeline uploads the batch envelope to the private Vercel
// Blob store; the blob-enqueue cron /api/cron/blob-enqueue reads the blob
// and inserts the queue row — see docs/path-b-blob.md), and this cron
// claims pending rows and calls processBatch IN-PROCESS. No Bearer
// token is involved at any point on this path. See docs/vercel-ingest.md
// for the full end-to-end flow.
//
// Protection: the route only runs when the request carries
// "Authorization: Bearer <CRON_SECRET>" — the same secret the newsletter
// cron already uses, so no new env var is needed. Vercel Cron sends that
// header automatically when CRON_SECRET is set in the project. Without
// CRON_SECRET the route returns 503 and drains nothing (fail closed, the
// same pattern as app/api/cron/newsletter/route.ts).
//
// Up to MAX_BATCHES_PER_RUN batches per invocation (bounded work, fits in
// maxDuration): the loop stops early when the queue is empty or the
// ~20s time budget is used, so a single slow batch can never push the
// invocation past maxDuration=60. If the invocation times out or crashes,
// a claimed row stays 'processing' and is reclaimable after 15 minutes;
// processBatch is idempotent on batch_id, so a retry returns the stored
// result if the transaction committed, or re-processes cleanly if it did
// not. A batch that fails 3 times is marked 'failed' for a human to
// inspect (the batch file is parked, never re-sent under a new batch_id).
// A failed batch is recorded in the run summary and does NOT stop the
// loop — one poison batch must not block the other 7.
//
// The cron does NOT revalidate: revalidation happens once after a load
// (the daily revalidate), not once per batch.
import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { hasDb, sql } from "@/lib/db";
import { processBatch, rowsFromJson } from "@/lib/ingest-core";
import { refreshPromptStatsIfStale } from "@/lib/prompt-schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Loop: up to MAX_BATCHES_PER_RUN batches or RUN_BUDGET_MS, whichever
// comes first. A timeout is safe to retry: the row is reclaimed after
// 15 minutes and processBatch is idempotent on batch_id.
export const maxDuration = 60;

const MAX_ATTEMPTS = 3;
const STALE_PROCESSING_MINUTES = 15;
// Drain up to 8 batches per invocation (was 20, lowered 6 Dec 2026 after
// the cron OOM/timeout failures on Issue #15: smaller runs leave headroom
// inside maxDuration=60). At 8 batches per minute the theoretical drain
// is 11,520/day, far above the 2,000+/day the 10,000-category push needs.
// The ~20s budget is the binding limit in practice (lowered from 35s on
// 6 Dec 2026 after 10 ingest timeouts/hour: the budget is only checked
// before a batch starts, so a batch starting at 34s could still run
// past 60s): the loop never STARTS a batch once the budget is used, so
// the invocation always finishes inside maxDuration=60.
const MAX_BATCHES_PER_RUN = 8;
const RUN_BUDGET_MS = 20_000;

type QueueRow = {
  queue_id: string;
  batch_id: string;
  agent_id: string;
  category: string;
  rows: unknown;
  attempts: number;
};

type BatchSummary = {
  batch_id: string;
  category: string;
  status: "done" | "failed" | "pending";
  accepted: number;
  rejected: Record<string, number>;
  error?: string;
};

type Db = ReturnType<typeof sql>;

function cronAuthed(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET || "";
  if (!secret) return false;
  const got = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!got) return false;
  const a = Buffer.from(secret);
  const b = Buffer.from(got);
  return a.length === b.length && timingSafeEqual(a, b);
}

// Claim one pending row (or a row stuck in 'processing' for more than
// 15 minutes after a timeout/crash). FOR UPDATE SKIP LOCKED means two
// overlapping invocations never claim the same row. Returns null when
// the queue is empty.
async function claimOneBatch(db: Db): Promise<QueueRow | null> {
  const claimed = await db<QueueRow[]>`
    with next as (
      select queue_id from ingest_queue
      where status = 'pending'
        or (status = 'processing' and updated_at < now() - make_interval(mins => ${STALE_PROCESSING_MINUTES}))
      order by created_at asc
      limit 1
      for update skip locked
    )
    update ingest_queue q
    set status = 'processing', attempts = q.attempts + 1, updated_at = now()
    from next
    where q.queue_id = next.queue_id
    returning q.queue_id, q.batch_id, q.agent_id, q.category, q.rows, q.attempts
  `;
  return claimed.length ? claimed[0] : null;
}

// Mark a claimed row failed/pending after a validation or processing
// failure, using the same rule as before: 'failed' once attempts reach
// MAX_ATTEMPTS, otherwise back to 'pending' for a later run.
async function failBatch(db: Db, row: QueueRow, message: string): Promise<BatchSummary> {
  const status = row.attempts >= MAX_ATTEMPTS ? "failed" : "pending";
  await db`
    update ingest_queue
    set status = ${status}, error = ${message.slice(0, 2000)}, updated_at = now()
    where queue_id = ${row.queue_id}::uuid
  `;
  return { batch_id: row.batch_id, category: row.category, status, accepted: 0, rejected: {}, error: message };
}

// Process one claimed batch: validate rows, run the gate + the single
// multi-row INSERT in processBatch, mark the queue row done. A bad
// category will never succeed on retry, so it is failed outright.
async function runOneBatch(db: Db, row: QueueRow): Promise<BatchSummary> {
  try {
    const { rows, badLines } = rowsFromJson(row.rows);
    if (badLines > 0 || !rows.length) {
      return await failBatch(db, row, `queued batch ${row.batch_id} has ${badLines} bad row(s)`);
    }
    if (rows.length > 5000) {
      return await failBatch(db, row, `queued batch ${row.batch_id} has ${rows.length} rows, max 5000`);
    }
    const result = await processBatch(db, row.batch_id, row.agent_id, row.category, rows);
    await db`
      update ingest_queue
      set status = 'done', result = ${db.json(result)}, error = null, updated_at = now()
      where queue_id = ${row.queue_id}::uuid
    `;
    return { batch_id: row.batch_id, category: row.category, status: "done", accepted: result.accepted, rejected: result.rejected };
  } catch (e) {
    const err = e as { code?: string; message?: string };
    if (err.code === "unknown-category" || err.code === "no-group") {
      await db`
        update ingest_queue
        set status = 'failed', error = ${String(err.message || err.code).slice(0, 2000)}, updated_at = now()
        where queue_id = ${row.queue_id}::uuid
      `;
      return { batch_id: row.batch_id, category: row.category, status: "failed", accepted: 0, rejected: {}, error: err.message };
    }
    console.error("ingest cron batch failed", e);
    return await failBatch(db, row, `ingest failed for batch ${row.batch_id}: ${String(err.message || e).slice(0, 500)}`);
  }
}

export async function GET(req: NextRequest) {
  if (!process.env.CRON_SECRET) {
    return NextResponse.json({ ok: false, error: "ingest cron not configured (CRON_SECRET missing)" }, { status: 503 });
  }
  if (!cronAuthed(req)) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  if (!hasDb()) {
    return NextResponse.json({ ok: false, error: "database not configured" }, { status: 503 });
  }
  const db = sql();
  const startedAt = Date.now();
  const batches: BatchSummary[] = [];
  let stopped: "limit" | "time-budget" | "queue-empty" | "claim-error" = "queue-empty";
  let claimError: string | null = null;
  while (batches.length < MAX_BATCHES_PER_RUN) {
    if (Date.now() - startedAt >= RUN_BUDGET_MS) {
      stopped = "time-budget";
      break;
    }
    let row: QueueRow | null;
    try {
      row = await claimOneBatch(db);
    } catch (e) {
      const err = e as { code?: string };
      // The queue migration (scripts/migrate-ingest-queue.sql) has not been
      // applied yet: the table does not exist. Fail closed, do not create it.
      if (err.code === "42P01") {
        return NextResponse.json(
          { ok: false, error: "ingest queue not configured (run scripts/migrate-ingest-queue.sql)", processed: batches.length, batches },
          { status: 503 },
        );
      }
      console.error("ingest cron claim failed", e);
      claimError = "ingest cron failed";
      stopped = "claim-error";
      break;
    }
    if (!row) {
      stopped = "queue-empty";
      break;
    }
    batches.push(await runOneBatch(db, row));
  }
  // Refresh the cached prompt_stats totals (at most once every 10 min,
  // Issue #15 comment 7473696039) so finished categories become visible
  // without a manual refresh. Best-effort: a refresh failure must never
  // fail the cron run — the batches above are already committed.
  try {
    if (await refreshPromptStatsIfStale(db)) {
      console.log("ingest prompt_stats refreshed");
    }
  } catch (e) {
    console.warn("ingest cron prompt_stats refresh skipped", e);
  }
  if (batches.length >= MAX_BATCHES_PER_RUN && stopped !== "claim-error") {
    stopped = "limit";
  }
  const elapsedMs = Date.now() - startedAt;
  if (claimError) {
    return NextResponse.json(
      { ok: false, error: claimError, processed: batches.length, batches, stopped, elapsed_ms: elapsedMs },
      { status: 500 },
    );
  }
  return NextResponse.json({
    ok: true,
    processed: batches.length,
    batches,
    stopped,
    elapsed_ms: elapsedMs,
    ...(stopped === "queue-empty" && batches.length === 0 ? { skipped: "queue-empty" } : {}),
  });
}
