// Ingest queue drain. Called by Vercel Cron every 10 minutes WHILE A LOAD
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
// claims one pending row and calls processBatch IN-PROCESS. No Bearer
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
// One batch per invocation (bounded work, fits in maxDuration). If the
// invocation times out or crashes, the claimed row stays 'processing' and
// is reclaimable after 15 minutes; processBatch is idempotent on batch_id,
// so a retry returns the stored result if the transaction committed, or
// re-processes cleanly if it did not. A batch that fails 3 times is marked
// 'failed' for a human to inspect (the batch file is parked, never
// re-sent under a new batch_id).
//
// The cron does NOT revalidate: revalidation happens once after a load
// (the daily revalidate), not once per batch.
import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { hasDb, sql } from "@/lib/db";
import { processBatch, rowsFromJson } from "@/lib/ingest-core";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// One batch per run; 60s covers a 5,000-row batch. A timeout is safe to
// retry: the row is reclaimed after 15 minutes and processBatch is
// idempotent on batch_id.
export const maxDuration = 60;

const MAX_ATTEMPTS = 3;
const STALE_PROCESSING_MINUTES = 15;

type QueueRow = {
  queue_id: string;
  batch_id: string;
  agent_id: string;
  category: string;
  rows: unknown;
  attempts: number;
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
    return NextResponse.json({ ok: false, error: "ingest cron not configured (CRON_SECRET missing)" }, { status: 503 });
  }
  if (!cronAuthed(req)) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  if (!hasDb()) {
    return NextResponse.json({ ok: false, error: "database not configured" }, { status: 503 });
  }
  const db = sql();
  // Claim one pending row (or a row stuck in 'processing' for more than
  // 15 minutes after a timeout/crash). FOR UPDATE SKIP LOCKED means two
  // overlapping invocations never claim the same row.
  let claimed: QueueRow[];
  try {
    claimed = await db<QueueRow[]>`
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
  } catch (e) {
    const err = e as { code?: string };
    // The queue migration (scripts/migrate-ingest-queue.sql) has not been
    // applied yet: the table does not exist. Fail closed, do not create it.
    if (err.code === "42P01") {
      return NextResponse.json({ ok: false, error: "ingest queue not configured (run scripts/migrate-ingest-queue.sql)" }, { status: 503 });
    }
    console.error("ingest cron claim failed", e);
    return NextResponse.json({ ok: false, error: "ingest cron failed" }, { status: 500 });
  }
  if (!claimed.length) {
    return NextResponse.json({ ok: true, processed: 0, skipped: "queue-empty" });
  }
  const row = claimed[0];
  const fail = async (message: string) => {
    const status = row.attempts >= MAX_ATTEMPTS ? "failed" : "pending";
    await db`
      update ingest_queue
      set status = ${status}, error = ${message.slice(0, 2000)}, updated_at = now()
      where queue_id = ${row.queue_id}::uuid
    `;
    return NextResponse.json({ ok: false, error: message, batch_id: row.batch_id, status }, { status: 500 });
  };
  try {
    const { rows, badLines } = rowsFromJson(row.rows);
    if (badLines > 0 || !rows.length) {
      return await fail(`queued batch ${row.batch_id} has ${badLines} bad row(s)`);
    }
    if (rows.length > 5000) {
      return await fail(`queued batch ${row.batch_id} has ${rows.length} rows, max 5000`);
    }
    const result = await processBatch(db, row.batch_id, row.agent_id, row.category, rows);
    await db`
      update ingest_queue
      set status = 'done', result = ${JSON.stringify(result)}::jsonb, error = null, updated_at = now()
      where queue_id = ${row.queue_id}::uuid
    `;
    return NextResponse.json({ ok: true, processed: 1, ...result });
  } catch (e) {
    const err = e as { code?: string; message?: string };
    if (err.code === "unknown-category" || err.code === "no-group") {
      // A bad category will never succeed on retry: fail it outright.
      await db`
        update ingest_queue
        set status = 'failed', error = ${String(err.message || err.code).slice(0, 2000)}, updated_at = now()
        where queue_id = ${row.queue_id}::uuid
      `;
      return NextResponse.json({ ok: false, error: err.message, batch_id: row.batch_id, status: "failed" }, { status: 500 });
    }
    console.error("ingest cron batch failed", e);
    return await fail(`ingest failed for batch ${row.batch_id}: ${String(err.message || e).slice(0, 500)}`);
  }
}
