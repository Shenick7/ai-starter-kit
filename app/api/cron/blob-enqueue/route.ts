// Blob enqueue cron (Path B). Called by Vercel Cron every minute WHILE
// A LOAD IS SCHEDULED — the cron entry is added to vercel.json when Shenick
// approves a load and removed when the load finishes, so Neon can scale to
// zero when no load is running (see docs/path-b-blob.md). It can also be
// triggered manually with
// curl -H "Authorization: Bearer $CRON_SECRET" https://aikitstart.com/api/cron/blob-enqueue
//
// This is the first half of the Path B flow. The pipeline uploads an
// approved batch envelope (one JSON object: batch_id, agent_id, category,
// rows) to the private Vercel Blob store; this cron reads the blobs
// oldest-first, validates each envelope, and writes ONE ingest_queue row
// per blob (idempotent on batch_id), then deletes the blob. The drain cron
// (/api/cron/ingest) then claims the queue rows and calls processBatch.
// No Bearer token is involved at any point on this path except the cron's
// own CRON_SECRET auth and the Blob token, which only this server reads.
// See docs/path-b-blob.md for the full end-to-end flow.
//
// Protection: the route only runs when the request carries
// "Authorization: Bearer <CRON_SECRET>" — the same secret the newsletter
// cron already uses, so no new env var is needed. Vercel Cron sends that
// header automatically when CRON_SECRET is set in the project. Without
// CRON_SECRET the route returns 503 and enqueues nothing (fail closed,
// the same pattern as app/api/cron/ingest/route.ts). Without
// BLOB_READ_WRITE_TOKEN it also returns 503 (fail closed).
//
// Up to 25 blobs per invocation (bounded by the ~35s time budget, fits
// in maxDuration). If the invocation times out or crashes after the queue
// row committed but before the blob was deleted, the next run re-reads
// the same blob and the enqueue is a no-op (the batch_id is already
// queued), then retries the delete. A blob that fails validation can never
// be enqueued, so it is deleted instead of being retried forever — the
// pipeline's local batch file is the record, and the reason is logged
// (no prompt text is ever logged). A blob that fails with a transient
// error (read/enqueue) is recorded in the run summary and left in place
// for the next run; it does NOT stop the loop, so one bad blob never
// blocks the rest.
//
// The cron does NOT ingest prompts and does NOT revalidate: the drain cron
// ingests, and revalidation happens once after a load (the daily
// revalidate), not once per batch.
import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { hasDb, sql } from "@/lib/db";
import {
  BLOB_MAX_BYTES,
  blobConfigured,
  deleteBlob,
  enqueueBlobBatch,
  enqueueReplaceBatch,
  listIngestBlobs,
  listReplaceBlobs,
  parkReplaceBlob,
  parseBlobBatch,
  readBlobText,
} from "@/lib/blob-ingest";
import { swapEnabled } from "@/lib/swap-flag";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Loop over at most MAX_BLOBS_PER_RUN blobs until the ~35s budget is
// used. A timeout is safe to retry: the enqueue is idempotent on batch_id
// (see lib/blob-ingest.ts).
export const maxDuration = 60;

// Stop starting new blobs once this much of the invocation has elapsed,
// so the run always finishes inside maxDuration=60. At most
// MAX_BLOBS_PER_RUN blobs per invocation (capped 6 Dec 2026 after the
// cron OOM/timeout failures on Issue #15): blobs past the cap are NOT
// kept as outcome entries — only a count is recorded, so a long backlog
// cannot grow the response (or the memory) unboundedly.
const RUN_BUDGET_MS = 35_000;
const MAX_BLOBS_PER_RUN = 25;

type BlobOutcome = {
  pathname: string;
  status: "enqueued" | "skipped" | "error";
  batch_id?: string;
  category?: string;
  rows?: number;
  reason?: string;
  error?: string;
};

function cronAuthed(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET || "";
  if (!secret) return false;
  const got = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!got) return false;
  const a = Buffer.from(secret);
  const b = Buffer.from(got);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(req: NextRequest) {
  if (!process.env.CRON_SECRET) {
    return NextResponse.json({ ok: false, error: "blob enqueue not configured (CRON_SECRET missing)" }, { status: 503 });
  }
  if (!cronAuthed(req)) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  if (!blobConfigured()) {
    return NextResponse.json({ ok: false, error: "blob ingest not configured (BLOB_READ_WRITE_TOKEN missing)" }, { status: 503 });
  }
  if (!hasDb()) {
    return NextResponse.json({ ok: false, error: "database not configured" }, { status: 503 });
  }
  const db = sql();
  let blobs;
  try {
    blobs = await listIngestBlobs();
    // Parked replace files are listed only when the flag is on, and they
    // are appended after ingest/ so a live campaign keeps the first slots.
    if (swapEnabled()) blobs = blobs.concat(await listReplaceBlobs());
  } catch (e) {
    console.error("blob enqueue list failed", e);
    return NextResponse.json({ ok: false, error: "blob list failed" }, { status: 500 });
  }
  if (!blobs.length) {
    return NextResponse.json({ ok: true, processed: 0, skipped: "blob-empty", outcomes: [] });
  }
  const startedAt = Date.now();
  const outcomes: BlobOutcome[] = [];
  let processed = 0;
  let skippedBeyondCap = 0;
  let stopped: "all" | "time-budget" | "limit" = "all";
  let hadError = false;
  for (let i = 0; i < blobs.length; i++) {
    if (i >= MAX_BLOBS_PER_RUN) {
      // Cap reached: count the remaining blobs as skipped and drop the
      // references — no outcome entry per skipped blob.
      skippedBeyondCap = blobs.length - i;
      stopped = "limit";
      break;
    }
    const blob = blobs[i];
    if (Date.now() - startedAt >= RUN_BUDGET_MS) {
      stopped = "time-budget";
      break;
    }
    // A blob whose listed size already exceeds the cap can never be valid,
    // so skip it (and delete it) without calling get for it.
    if (blob.size > BLOB_MAX_BYTES) {
      console.error("blob enqueue blob too large", blob.pathname, blob.size);
      try {
        await deleteBlob(blob.pathname);
      } catch (delErr) {
        console.error("blob enqueue delete of too-large blob failed", blob.pathname, delErr);
      }
      outcomes.push({ pathname: blob.pathname, status: "skipped", reason: "blob-too-large" });
      continue;
    }
    // Read the oldest blob. A transient read failure leaves the blob in place
    // for the next run; a blob that vanished between list and get is skipped.
    let text: string | null;
    try {
      text = await readBlobText(blob.pathname);
    } catch (e) {
      console.error("blob enqueue read failed", blob.pathname, e);
      outcomes.push({ pathname: blob.pathname, status: "error", error: "blob read failed" });
      hadError = true;
      continue;
    }
    if (text === null) {
      outcomes.push({ pathname: blob.pathname, status: "skipped", reason: "blob-gone" });
      continue;
    }
    // Validate the envelope. A malformed blob can never be enqueued, so it is
    // deleted (the pipeline's local batch file is the record; the reason is
    // logged) instead of being retried forever. No prompt text is logged.
    let batch;
    try {
      batch = parseBlobBatch(text);
    } catch (e) {
      const message = e instanceof Error ? e.message : "blob-batch-invalid";
      console.error("blob enqueue invalid batch", blob.pathname, message);
      try {
        await deleteBlob(blob.pathname);
      } catch (delErr) {
        console.error("blob enqueue delete of invalid batch failed", blob.pathname, delErr);
      }
      outcomes.push({ pathname: blob.pathname, status: "skipped", reason: "blob-invalid", error: message });
      continue;
    }
    // A replace batch never enters the normal ingest insert. With the flag
    // off it is parked under replacements/ so it cannot block ingest/.
    // With the flag on it is queued as a replace envelope. A normal batch
    // (no mode) still calls enqueueBlobBatch and nothing else.
    if (batch.mode === "replace" && !swapEnabled()) {
      try {
        await parkReplaceBlob(batch.batchId, text, blob.pathname);
        outcomes.push({ pathname: blob.pathname, status: "skipped", batch_id: batch.batchId, category: batch.category, reason: "swap-disabled" });
      } catch (e) {
        console.error("blob enqueue park replace failed", blob.pathname, e);
        outcomes.push({ pathname: blob.pathname, status: "error", batch_id: batch.batchId, error: "replace park failed" });
        hadError = true;
      }
      continue;
    }
    // Enqueue (idempotent on batch_id). The queue row is the record from here
    // on, so the blob is deleted after a successful enqueue. If the delete
    // fails, the next run re-reads the same blob and the enqueue is a no-op
    // (already queued), then retries the delete.
    let inserted: boolean;
    try {
      if (batch.mode === "replace") {
        ({ inserted } = await enqueueReplaceBatch(db, batch));
      } else {
        ({ inserted } = await enqueueBlobBatch(db, batch));
      }
    } catch (e) {
      const err = e as { code?: string };
      // The queue migration (scripts/migrate-ingest-queue.sql) has not been
      // applied yet: the table does not exist. Fail closed, do not create it,
      // and leave the blob in place for the next run.
      if (err.code === "42P01") {
        return NextResponse.json(
          { ok: false, error: "ingest queue not configured (run scripts/migrate-ingest-queue.sql)", processed, outcomes, skipped_beyond_cap: skippedBeyondCap },
          { status: 503 },
        );
      }
      console.error("blob enqueue insert failed", batch.batchId, e);
      outcomes.push({ pathname: blob.pathname, status: "error", batch_id: batch.batchId, error: "blob enqueue failed" });
      hadError = true;
      continue;
    }
    try {
      await deleteBlob(blob.pathname);
    } catch (e) {
      console.error("blob enqueue delete failed (blob will be re-read next run)", blob.pathname, e);
    }
    if (!inserted) {
      outcomes.push({ pathname: blob.pathname, status: "skipped", batch_id: batch.batchId, category: batch.category, reason: "batch-already-queued" });
    } else {
      processed++;
      outcomes.push({ pathname: blob.pathname, status: "enqueued", batch_id: batch.batchId, category: batch.category, rows: batch.rows.length });
    }
  }
  const elapsedMs = Date.now() - startedAt;
  if (hadError) {
    return NextResponse.json(
      { ok: false, error: "blob enqueue had errors", processed, outcomes, skipped_beyond_cap: skippedBeyondCap, stopped, elapsed_ms: elapsedMs },
      { status: 500 },
    );
  }
  return NextResponse.json({ ok: true, processed, outcomes, skipped_beyond_cap: skippedBeyondCap, stopped, elapsed_ms: elapsedMs });
}
