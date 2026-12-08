// Path B blob ingest (see docs/path-b-blob.md).
//
// Approved batches live as files in the private Vercel Blob store. The
// blob-enqueue cron (app/api/cron/blob-enqueue/route.ts) uses this module
// to list the blobs, read the oldest one, validate it, and write it into
// ingest_queue. The drain cron (app/api/cron/ingest/route.ts) then claims
// the queue row and calls processBatch — this module never ingests a
// prompt itself.
//
// The store is PRIVATE, so a blob is not fetchable via its plain URL.
// The SDK's `get(pathname, { access: 'private' })` is the authorized read
// path: it mints a short-lived signed URL server-side and fetches it.
// Do not replace it with a plain fetch of the blob URL.
//
// Auth: BLOB_READ_WRITE_TOKEN is Vercel-managed and storage-scoped. It is
// read here and passed to the SDK explicitly; it is never logged, never
// returned, and never written to the repo. Every caller checks
// blobConfigured() first and fails closed (503) when the token is unset.
// No prompt text is ever logged here — errors carry only counts, reasons,
// pathnames, and batch ids.
import "server-only";

import { del, get, list, put } from "@vercel/blob";
import type { JSONValue } from "postgres";
import {
  MAX_ROWS_PER_BATCH,
  rowsFromJson,
  UUID_RE,
  type IngestRow,
  type Sql,
} from "./ingest-core";
import { readBatchMode } from "./swap-flag";

// All approved batches live under this prefix in the private Blob store.
// Nothing else in the store is touched by the ingest cron.
export const BLOB_INGEST_PREFIX = "ingest/";
// Replace batches parked while SWAP_ENABLED is off, so they do not sit at
// the head of ingest/ and block the live campaign. The enqueue cron lists
// this prefix only when the flag is on.
export const BLOB_REPLACE_PREFIX = "replacements/";
// A batch envelope is at most ~2 MB (5,000 rows). Refuse anything far
// larger than that so a bad upload cannot make the cron read an unbounded
// blob into memory.
export const BLOB_MAX_BYTES = 10 * 1024 * 1024;
// How many blobs the cron lists per run. One invocation enqueues one blob
// (the oldest first), so this is only a bound on the list call.
export const BLOB_LIST_LIMIT = 1000;

export type BlobFile = {
  pathname: string;
  url: string;
  size: number;
  uploadedAt: Date;
};

export function blobConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

function blobToken(): string {
  return process.env.BLOB_READ_WRITE_TOKEN || "";
}

// List the ingest blobs, oldest first. The token is passed explicitly so
// the auth is always the storage-scoped token and never the project's
// OIDC token.
async function listPrefix(prefix: string): Promise<BlobFile[]> {
  const token = blobToken();
  const { blobs } = await list({ prefix, limit: BLOB_LIST_LIMIT, token });
  return blobs
    .map((b) => ({ pathname: b.pathname, url: b.url, size: b.size, uploadedAt: b.uploadedAt }))
    .sort((a, b) => a.uploadedAt.getTime() - b.uploadedAt.getTime());
}

export async function listIngestBlobs(): Promise<BlobFile[]> {
  return listPrefix(BLOB_INGEST_PREFIX);
}

export async function listReplaceBlobs(): Promise<BlobFile[]> {
  return listPrefix(BLOB_REPLACE_PREFIX);
}

// Read a private blob's content as text. Returns null when the blob is
// gone (deleted between list and get) or the fetch is a 304. Throws on a
// blob that is too large, before reading it.
export async function readBlobText(pathname: string): Promise<string | null> {
  const token = blobToken();
  const result = await get(pathname, { access: "private", token });
  if (!result) return null;
  if (result.statusCode !== 200 || !result.stream) return null;
  if (result.blob.size > BLOB_MAX_BYTES) {
    throw new Error(`blob too large: ${pathname} is ${result.blob.size} bytes (max ${BLOB_MAX_BYTES})`);
  }
  return await new Response(result.stream).text();
}

export async function deleteBlob(pathname: string): Promise<void> {
  await del(pathname, { token: blobToken() });
}

export type BlobBatch = {
  batchId: string;
  agentId: string;
  category: string;
  rows: IngestRow[];
  rawRows: unknown[];
  mode: "ingest" | "replace";
  replaceRunId: string | null;
};

// The blob file format (see docs/path-b-blob.md): one JSON object (the
// "envelope") carrying the batch metadata with the rows:
//   { "batch_id": "<uuid>", "agent_id": "<agent id>",
//     "category": "<category slug>",
//     "rows": [{ "title": "...", "body": "...",
//                "use_case": "...", "sub_topic": "..." }, ...] }
// A replacement batch adds "mode": "replace" and "replace_run_id" (a UUID
// shared by every batch of that category). Its rows may set "is_free": true.
// The rows are validated with the same rules as the queue (rowsFromJson):
// a row with no title or no body is a bad line, not a prompt. On a normal
// batch `is_free` is ignored (the worker assigns free/paid from the quota).
// On a replace batch the raw rows are stored as-is, and the first 25
// accepted rows with is_free true stay free. The raw rows are returned
// alongside the validated rows so the enqueue step stores exactly what
// arrived in the envelope.
export function parseBlobBatch(text: string): BlobBatch {
  let obj: unknown;
  try {
    obj = JSON.parse(text);
  } catch {
    throw new Error("blob-batch-invalid: file is not valid JSON");
  }
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
    throw new Error("blob-batch-invalid: file must be one JSON object");
  }
  const rec = obj as Record<string, unknown>;
  const batchId = typeof rec.batch_id === "string" ? rec.batch_id : "";
  if (!UUID_RE.test(batchId)) {
    throw new Error("blob-batch-invalid: batch_id must be a UUID");
  }
  const agentId = typeof rec.agent_id === "string" ? rec.agent_id.trim() : "";
  if (!agentId) {
    throw new Error("blob-batch-invalid: agent_id is required");
  }
  const category = typeof rec.category === "string" ? rec.category.trim() : "";
  if (!category) {
    throw new Error("blob-batch-invalid: category is required");
  }
  if (!Array.isArray(rec.rows)) {
    throw new Error("blob-batch-invalid: rows must be an array");
  }
  const rawRows: unknown[] = rec.rows;
  if (!rawRows.length) {
    throw new Error("blob-batch-invalid: rows is empty");
  }
  if (rawRows.length > MAX_ROWS_PER_BATCH) {
    throw new Error(`blob-batch-invalid: ${rawRows.length} rows (max ${MAX_ROWS_PER_BATCH})`);
  }
  const { rows, badLines } = rowsFromJson(rawRows);
  if (badLines > 0) {
    throw new Error(`blob-batch-invalid: ${badLines} row(s) have no title or body`);
  }
  if (!rows.length) {
    throw new Error("blob-batch-invalid: no usable rows");
  }
  const { mode, replaceRunId } = readBatchMode(rec);
  return { batchId, agentId, category, rows, rawRows, mode, replaceRunId };
}

// Write an approved batch into ingest_queue. Idempotent on batch_id: a
// re-sent batch is a no-op (returns inserted: false). The rows are stored
// as JSONB exactly as they arrived in the envelope, so the drain cron
// (/api/cron/ingest) validates them with rowsFromJson the same way it does
// for any queued batch.
export async function enqueueBlobBatch(db: Sql, batch: BlobBatch): Promise<{ inserted: boolean }> {
  // NOTE: store the rows with db.json(...), not JSON.stringify(...)::jsonb.
  // The stringified form was double-encoded into a JSONB *string* (the
  // queue then held a string, not an array), so rowsFromJson reported
  // "1 bad row" and every batch failed. db.json serialises once.
  const inserted = await db<{ queue_id: string }[]>`
    insert into ingest_queue (batch_id, agent_id, category, rows)
    values (${batch.batchId}::uuid, ${batch.agentId}, ${batch.category}, ${db.json(batch.rawRows as unknown as JSONValue)})
    on conflict (batch_id) do nothing
    returning queue_id
  `;
  return { inserted: inserted.length > 0 };
}

// A replace batch is stored as one JSON object so the drain can tell it
// from a normal array payload without a new ingest_queue column. The
// normal enqueue above is unchanged and still stores a JSON array.
export async function enqueueReplaceBatch(db: Sql, batch: BlobBatch): Promise<{ inserted: boolean }> {
  if (batch.mode !== "replace" || !batch.replaceRunId) {
    throw new Error("blob-batch-invalid: replace batch is missing replace_run_id");
  }
  const payload = { mode: "replace", replace_run_id: batch.replaceRunId, rows: batch.rawRows };
  const inserted = await db<{ queue_id: string }[]>`
    insert into ingest_queue (batch_id, agent_id, category, rows)
    values (${batch.batchId}::uuid, ${batch.agentId}, ${batch.category}, ${db.json(payload as unknown as JSONValue)})
    on conflict (batch_id) do nothing
    returning queue_id
  `;
  return { inserted: inserted.length > 0 };
}

// Move a replace blob out of ingest/ while the flag is off. The bytes are
// unchanged. A failure leaves the original in place for the next run.
export async function parkReplaceBlob(batchId: string, text: string, sourcePath: string): Promise<void> {
  const token = blobToken();
  await put(`${BLOB_REPLACE_PREFIX}${batchId}.json`, text, {
    access: "private",
    token,
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
  });
  await del(sourcePath, { token });
}
