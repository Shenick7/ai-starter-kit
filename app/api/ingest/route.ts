// Ingest route for aikitstart.com — the Vercel (live) ingest path.
//
// POST /api/ingest — headers: Authorization: Bearer $INGEST_SECRET,
//   X-Batch-Id: <uuid, one per batch, saved by the agent>,
//   X-Agent-Id: <agent id>, X-Category: <category slug>.
//   Body: one JSON object per line (JSONL), max 5,000 rows.
//   Each row: { title, body, use_case?, sub_topic?, is_free? }.
//   is_free is ignored: the worker assigns free/paid from the quota.
// GET /api/ingest — { ok: true, workers: "vercel", queue: N } (liveness only).
//
// This is the same ingest as the standalone worker
// (scripts/ingest-worker.ts), moved onto Vercel so it can read the
// INGEST_SECRET that already lives in Vercel env vars. The gate,
// idempotency, quota, advisory lock, and ON CONFLICT semantics are
// IDENTICAL: the route calls processBatch from lib/ingest-core.ts, whose
// body is a verbatim copy of the worker's (verified by diff). The worker
// file itself is unchanged and remains the legacy standalone path.
//
// Auth: the Bearer token is compared to process.env.INGEST_SECRET with a
// timing-safe compare. If the env var is unset, EVERY request is rejected
// (fail closed, like the worker). The secret is never logged or returned.
//
// The refill pipeline cannot use this route directly — nobody outside
// Vercel knows the token value. The refill submits batches through the
// ingest queue instead (ingest_queue table + /api/cron/ingest), which the
// Vercel cron drains in-process with no token. See docs/vercel-ingest.md.
//
// Serverless notes: the route uses the app's pooled client (lib/db.ts
// sql(), which prefers the pooled DATABASE_URL and caps at PG_MAX, default
// 3 connections per instance, prepare: false for PgBouncer). One batch
// runs in ONE transaction holding one connection. maxDuration is 60s; if
// a batch times out, the caller retries with the SAME batch_id and the
// idempotency in processBatch returns the stored result if the transaction
// committed, or re-processes cleanly if it did not.
//
// The 0.5 near-duplicate threshold (lib/ingest.ts NEAR_DUPLICATE_JACCARD)
// MUST be validated on 200 hand-labelled pairs and the result posted
// before any real batch runs through this route, and never raised above 0.7.
import { NextRequest, NextResponse } from "next/server";
import { hasDb, sql } from "@/lib/db";
import {
  MAX_QUEUE_DEPTH,
  MAX_ROWS_PER_BATCH,
  UUID_RE,
  parseJsonl,
  processBatch,
  queueDepth,
  rateLimited,
  secretMatches,
} from "@/lib/ingest-core";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Vercel Pro allows up to 300s; 60s covers a 5,000-row batch and keeps a
// hung invocation from holding a connection. A timeout is safe to retry:
// processBatch is idempotent on batch_id (see lib/ingest-core.ts).
export const maxDuration = 60;

// Vercel caps a function's request body at about 4.5 MB, so the route
// enforces a 4 MB limit (a platform 413 would otherwise fire before the
// route runs). A safe batch size for this path is 2,000 rows or fewer — a
// 5,000-row batch of max-size prompts is about 2.5–3 MB, which fits, but
// 2,000 rows leaves ample headroom. The queue/cron path has no HTTP body
// limit (rows are stored as JSONB), so it can take the full 5,000 rows.
// The POST route is used by ONE caller only, in sequence (a single
// operator submitting one batch at a time). It is not a multi-caller
// endpoint: the fixed worker pool (brief section 1a, 2–4 workers) is
// respected because the cron drains one batch per run and the POST route
// is never used concurrently. If a second caller is ever added, a
// database-backed concurrency cap must be implemented first.
const MAX_BODY_BYTES = 4 * 1024 * 1024;

export async function GET() {
  return NextResponse.json({ ok: true, workers: "vercel", queue: queueDepth.value });
}

export async function POST(req: NextRequest) {
  if (!hasDb()) {
    return NextResponse.json({ ok: false, error: "database not configured" }, { status: 503 });
  }
  // Same order as the standalone worker: queue depth, then auth, then the
  // headers, then the per-agent rate limit.
  if (queueDepth.value >= MAX_QUEUE_DEPTH) {
    return NextResponse.json({ ok: false, error: "queue full, retry later" }, { status: 429 });
  }
  const auth = req.headers.get("authorization") || "";
  const secret = auth.startsWith("Bearer ") ? auth.slice(7) : undefined;
  if (!secretMatches(secret)) {
    return NextResponse.json({ ok: false, error: "bad ingest secret" }, { status: 401 });
  }
  const batchId = req.headers.get("x-batch-id");
  const agentId = req.headers.get("x-agent-id");
  const category = req.headers.get("x-category");
  if (!batchId || !UUID_RE.test(batchId)) {
    return NextResponse.json({ ok: false, error: "X-Batch-Id must be a UUID" }, { status: 400 });
  }
  if (!agentId || !agentId.trim()) {
    return NextResponse.json({ ok: false, error: "X-Agent-Id is required" }, { status: 400 });
  }
  if (!category || !category.trim()) {
    return NextResponse.json({ ok: false, error: "X-Category is required" }, { status: 400 });
  }
  if (rateLimited(agentId)) {
    return NextResponse.json({ ok: false, error: "rate limited for this agent, retry later" }, { status: 429 });
  }
  queueDepth.value++;
  try {
    const text = await req.text();
    if (Buffer.byteLength(text, "utf8") > MAX_BODY_BYTES) {
      return NextResponse.json({ ok: false, error: "body too large" }, { status: 400 });
    }
    const { rows, badLines } = parseJsonl(text);
    if (badLines > 0) {
      return NextResponse.json({ ok: false, error: `${badLines} line(s) are not valid JSON objects` }, { status: 400 });
    }
    if (!rows.length) {
      return NextResponse.json({ ok: false, error: "empty batch" }, { status: 400 });
    }
    if (rows.length > MAX_ROWS_PER_BATCH) {
      return NextResponse.json({ ok: false, error: `batch too large: ${rows.length} rows, max ${MAX_ROWS_PER_BATCH}` }, { status: 400 });
    }
    const result = await processBatch(sql(), batchId, agentId, category, rows);
    return NextResponse.json(result);
  } catch (e) {
    const err = e as { code?: string; message?: string };
    if (err.code === "unknown-category" || err.code === "no-group") {
      return NextResponse.json({ ok: false, error: err.message }, { status: 400 });
    }
    console.error("ingest failed", e);
    return NextResponse.json({ ok: false, error: "ingest failed" }, { status: 500 });
  } finally {
    queueDepth.value--;
  }
}
