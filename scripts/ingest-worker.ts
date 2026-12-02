// Ingest worker (publishing brief section 1a, sections 2-6).
//
// A small FIXED pool of workers (run 2 to 4 instances of this script) is the
// only thing that talks to Neon for ingest. Agents never open a database
// connection: they POST batches to this worker's HTTP endpoint and the worker
// does the quality floor, the uniqueness gate, the quota allocation, and the
// insert.
//
//   INGEST_SECRET=... DATABASE_URL_UNPOOLED=... npx tsx scripts/ingest-worker.ts
//
// Endpoint: POST /ingest
//   Headers: Authorization: Bearer <INGEST_SECRET>
//            X-Batch-Id: <uuid>  X-Agent-Id: <agent id>  X-Category: <slug>
//   Body: JSONL, one JSON object per line: { title, text, useCase?, subTopic? }
//   202 { batch_id, received, status: "queued" } — processed async.
//   200 { batch_id, received, accepted, rejected } — the batch_id was already
//       processed; re-sending is a no-op returning the first result.
//   401 bad secret. 429 queue full or per-agent rate limit (back off and
//       retry with exponential backoff and jitter, max 8 tries, then park
//       the batch file and report it; never re-send the same content under
//       a new batch_id).
//   GET /health returns { ok, pending, workers }.
//
// Connection budget (Neon docs, neon.com/docs/connect/connection-pooling):
// max_connections scales with compute size — 0.25 CU = 112, 1 CU = 450,
// 2 CU = 901. Live SHOW max_connections on 2 Dec 2026 is 901 (2 CU), so
// half is 450. Each worker holds at most 2 direct (unpooled) connections,
// so 4 workers use at most 8 — far below half the limit. The site itself
// uses the pooled URL. Bulk COPY uses the unpooled URL (COPY cannot run
// through the transaction-mode pooler).
// Confirm the live limit before scaling workers: SHOW max_connections.

import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { timingSafeEqual } from "node:crypto";
import postgres from "postgres";
import {
  checkQuality,
  contentHash,
  extractSlots,
  jaccardEstimate,
  lshBands,
  minhashSignature,
  NEAR_DUPLICATE_JACCARD,
  normalizeBody,
  shingles,
  skeletonHash,
  skeletonText,
  wordCount,
  type IngestRow,
} from "../lib/ingest";
import { groupForSlug } from "../lib/prompt-groups";

const PORT = Number(process.env.INGEST_PORT || 3001);
const WORKERS = Number(process.env.INGEST_WORKERS || 2);
const MAX_QUEUE_DEPTH = Number(process.env.INGEST_MAX_QUEUE || 10);
const MAX_BATCH_ROWS = 5_000;
const MAX_BODY_BYTES = 10 * 1024 * 1024;
const RATE_LIMIT_PER_MINUTE = Number(process.env.INGEST_RATE_PER_MINUTE || 5);
const BATCH_TX_ROWS = 5_000; // 500-5,000 rows per transaction (brief section 6)

function databaseUrl(): string {
  return (
    process.env.DATABASE_URL_UNPOOLED ||
    process.env.DATABASE_URL_NON_POOLING ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    ""
  );
}

const sql = postgres(databaseUrl(), { max: 2, prepare: false, ssl: "require" });

function secretMatches(provided: string | undefined): boolean {
  const expected = process.env.INGEST_SECRET || "";
  if (!expected || !provided) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

type QueuedBatch = {
  batchId: string;
  agentId: string;
  category: string;
  lines: IngestRow[];
};

const queue: QueuedBatch[] = [];
let processing = false;
const rateHits = new Map<string, number[]>(); // agent_id -> timestamps (ms)

function rateLimited(agentId: string): boolean {
  const now = Date.now();
  const hits = (rateHits.get(agentId) || []).filter((t) => now - t < 60_000);
  if (hits.length >= RATE_LIMIT_PER_MINUTE) return true;
  hits.push(now);
  rateHits.set(agentId, hits);
  return false;
}

function readBody(req: IncomingMessage, limit: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on("data", (c: Buffer) => {
      size += c.length;
      if (size > limit) {
        reject(new Error("body too large"));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function send(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

type BatchResult = { batch_id: string; received: number; accepted: number; rejected: Record<string, string> };

async function existingBatch(batchId: string): Promise<BatchResult | null> {
  const rows = await sql<{ batch_id: string; received: number; accepted: number; rejected: Record<string, string> }[]>`
    select batch_id::text as batch_id, received, accepted, rejected
    from ingest_batches where batch_id = ${batchId}::uuid
  `;
  if (!rows.length) return null;
  return { batch_id: rows[0].batch_id, received: rows[0].received, accepted: rows[0].accepted, rejected: rows[0].rejected || {} };
}

async function processBatch(batch: QueuedBatch): Promise<void> {
  const { batchId, agentId, category, lines } = batch;
  const rejected: Record<string, string> = {};
  const acceptedRows: {
    publicId: string;
    title: string;
    body: string;
    useCase: string | null;
    isFree: boolean;
    sortKey: number;
    contentHash: Buffer;
    skeletonHash: Buffer;
    minhash: bigint[];
    sourceAgent: string;
    batchId: string;
  }[] = [];
  const subTopicCounts = new Map<string, number>();

  // 1. Quality floor (brief section 2) + normalise + hash. No DB yet.
  type Prepared = IngestRow & {
    normalised: string;
    skeleton: string;
    content: Buffer;
    skelHash: Buffer;
    sig: bigint[];
  };
  const prepared: Prepared[] = [];
  for (let i = 0; i < lines.length; i++) {
    const row = lines[i];
    const key = `line ${i + 1}`;
    const quality = checkQuality({ ...row, category });
    if (!quality.ok) {
      rejected[key] = quality.reasons.join("; ");
      continue;
    }
    const normalised = normalizeBody(row.text);
    const skeleton = skeletonText(normalised);
    const sig = minhashSignature(shingles(skeleton));
    prepared.push({
      ...row,
      normalised,
      skeleton,
      content: contentHash(normalised),
      skelHash: skeletonHash(skeleton),
      sig,
    });
  }

  // 2. One transaction per batch: advisory lock on the category (one agent
  // per category at a time), batched uniqueness checks, quota allocation,
  // COPY + insert, quota + batch bookkeeping.
  await sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(hashtext(${category}))`;

    // Ensure the category exists (group slug must never equal a category slug).
    const group = groupForSlug(category);
    if (group.slug === category) {
      throw new Error(`group slug equals category slug for ${category}`);
    }
    await tx`
      insert into prompt_categories (slug, name, parent_slug, emoji, blurb, sort_order)
      values (${category}, ${category}, ${group.slug}, ${group.emoji}, ${group.blurb}, ${group.sort})
      on conflict (slug) do nothing
    `;
    // Quota row (creates it at next_n = 1 for a new category).
    const quotaRows = await tx<{ next_n: number }[]>`
      insert into category_quota (category) values (${category})
      on conflict (category) do update set category = excluded.category
      returning next_n
    `;
    let nextN = quotaRows[0]?.next_n ?? 1;

    // Batched exact + skeleton duplicate check against non-retired rows.
    const contentHashes = prepared.map((p) => p.content);
    const skeletonHashes = prepared.map((p) => p.skelHash);
    const existingContent = new Set<string>();
    const existingSkeleton = new Set<string>();
    if (contentHashes.length) {
      const rows = await tx<{ h: Buffer }[]>`
        select content_hash as h from prompts
        where content_hash = any(${contentHashes}::bytea[]) and not retired
      `;
      for (const r of rows) existingContent.add(r.h.toString("hex"));
    }
    if (skeletonHashes.length) {
      const rows = await tx<{ h: Buffer }[]>`
        select skeleton_hash as h from prompts
        where skeleton_hash = any(${skeletonHashes}::bytea[]) and not retired
      `;
      for (const r of rows) existingSkeleton.add(r.h.toString("hex"));
    }

    // Batched near-duplicate candidates: all (band, bucket) pairs at once.
    const bandPairs: { band: number; bucket: bigint }[] = [];
    for (const p of prepared) for (const b of lshBands(p.sig)) bandPairs.push(b);
    const candidateIds = new Set<string>();
    if (bandPairs.length) {
      const bands = bandPairs.map((b) => b.band);
      const buckets = bandPairs.map((b) => b.bucket);
      const rows = await tx<{ prompt_id: string }[]>`
        select prompt_id::text as prompt_id from prompt_lsh
        where (band, bucket) in (
          select unnest(${bands}::smallint[]), unnest(${buckets}::bigint[])
        )
      `;
      for (const r of rows) candidateIds.add(r.prompt_id);
    }
    const candidateSigs = new Map<string, bigint[]>();
    if (candidateIds.size) {
      const ids = [...candidateIds];
      const rows = await tx<{ id: string; minhash: bigint[] | null }[]>`
        select id::text as id, minhash from prompts
        where id = any(${ids}::bigint[]) and not retired and minhash is not null
      `;
      for (const r of rows) if (r.minhash) candidateSigs.set(r.id, r.minhash.map((v) => BigInt(v)));
    }
    // Map each (band, bucket) to the candidate prompt ids in it.
    const bandToIds = new Map<string, string[]>();
    if (bandPairs.length) {
      const bands = bandPairs.map((b) => b.band);
      const buckets = bandPairs.map((b) => b.bucket);
      const rows = await tx<{ band: number; bucket: string; prompt_id: string }[]>`
        select band, bucket::text as bucket, prompt_id::text as prompt_id from prompt_lsh
        where (band, bucket) in (
          select unnest(${bands}::smallint[]), unnest(${buckets}::bigint[])
        )
      `;
      for (const r of rows) {
        const key = `${r.band}:${r.bucket}`;
        const list = bandToIds.get(key) || [];
        list.push(r.prompt_id);
        bandToIds.set(key, list);
      }
    }

    // 3. Gate each prepared row, allocate its number, and stage it.
    for (let i = 0; i < prepared.length; i++) {
      const p = prepared[i];
      const key = `line ${i + 1}`;
      if (existingContent.has(p.content.toString("hex"))) {
        rejected[key] = "exact duplicate (content_hash)";
        continue;
      }
      if (existingSkeleton.has(p.skelHash.toString("hex"))) {
        rejected[key] = "template duplicate (skeleton_hash)";
        continue;
      }
      let near: string | null = null;
      for (const b of lshBands(p.sig)) {
        const ids = bandToIds.get(`${b.band}:${b.bucket.toString()}`) || [];
        for (const id of ids) {
          const sig = candidateSigs.get(id);
          if (!sig) continue;
          if (jaccardEstimate(p.sig, sig) >= NEAR_DUPLICATE_JACCARD) {
            near = id;
            break;
          }
        }
        if (near) break;
      }
      if (near) {
        rejected[key] = `near-duplicate of ${near}`;
        continue;
      }
      // Sub-topic cap within this batch (max 12 per sub-topic per category).
      if (p.subTopic) {
        const n = (subTopicCounts.get(p.subTopic) || 0) + 1;
        if (n > 12) {
          rejected[key] = `sub-topic "${p.subTopic}" already has 12 prompts`;
          continue;
        }
        subTopicCounts.set(p.subTopic, n);
      }
      if (nextN > 1025) {
        rejected[key] = "category is complete (1,025 prompts)";
        continue;
      }
      const sortKey = nextN;
      nextN++;
      acceptedRows.push({
        publicId: `${category}-${sortKey}`,
        title: p.title.trim(),
        body: p.text.trim(),
        useCase: p.useCase ?? null,
        isFree: sortKey <= 25,
        sortKey,
        contentHash: p.content,
        skeletonHash: p.skelHash,
        minhash: p.sig,
        sourceAgent: agentId,
        batchId,
      });
    }

    // 4. Bulk insert the accepted rows (COPY into a staging table, then
    // INSERT ... ON CONFLICT (content_hash) DO NOTHING). 500-5,000 rows
    // per transaction (brief section 6); a batch is at most 5,000 rows.
    if (acceptedRows.length) {
      await tx.unsafe(`create temp table if not exists ingest_import (
        public_id text, category text, title text, body text, use_case text,
        is_free boolean, sort_key integer, content_hash bytea,
        skeleton_hash bytea, minhash bigint[], source_agent text, batch_id uuid
      )`);
      await tx.unsafe("truncate ingest_import");
      const copy = await tx`copy ingest_import
        (public_id, category, title, body, use_case, is_free, sort_key,
         content_hash, skeleton_hash, minhash, source_agent, batch_id)
        from stdin`.writable();
      const escape = (v: string): string =>
        v.replace(/\\/g, "\\\\").replace(/\t/g, "\\t").replace(/\n/g, "\\n").replace(/\r/g, "\\r");
      const toHex = (b: Buffer): string => `\\x${b.toString("hex")}`;
      const lines = acceptedRows.map((r) =>
        [
          escape(r.publicId),
          escape(category),
          escape(r.title),
          escape(r.body),
          r.useCase == null ? "\\N" : escape(r.useCase),
          r.isFree ? "true" : "false",
          String(r.sortKey),
          toHex(r.contentHash),
          toHex(r.skeletonHash),
          `{${r.minhash.map((v) => v.toString()).join(",")}}`,
          escape(r.sourceAgent),
          r.batchId,
        ].join("\t") + "\n",
      );
      const { Readable } = await import("node:stream");
      const { pipeline } = await import("node:stream/promises");
      await pipeline(Readable.from(lines), copy);
      await tx`
        insert into prompts
          (public_id, category, title, body, use_case, is_free, sort_key,
           content_hash, skeleton_hash, minhash, source_agent, batch_id, retired)
        select public_id, category, title, body, use_case, is_free, sort_key,
          content_hash, skeleton_hash, minhash, source_agent, batch_id, false
        from ingest_import
        on conflict (content_hash) do nothing
      `;
      // LSH bands for the newly inserted rows (prompt_id from the insert).
      const inserted = await tx<{ id: string; minhash: bigint[] | null }[]>`
        select id::text as id, minhash from prompts
        where batch_id = ${batchId}::uuid and category = ${category}
      `;
      if (inserted.length) {
        const bandRows: { band: number; bucket: bigint; prompt_id: string }[] = [];
        for (const row of inserted) {
          if (!row.minhash) continue;
          const sig = row.minhash.map((v) => BigInt(v));
          for (const b of lshBands(sig)) bandRows.push({ band: b.band, bucket: b.bucket, prompt_id: row.id });
        }
        if (bandRows.length) {
          const bands = bandRows.map((r) => r.band);
          const buckets = bandRows.map((r) => r.bucket);
          const ids = bandRows.map((r) => r.prompt_id);
          await tx`
            insert into prompt_lsh (band, bucket, prompt_id)
            select unnest(${bands}::smallint[]), unnest(${buckets}::bigint[]), unnest(${ids}::bigint[])
            on conflict do nothing
          `;
        }
      }
      await tx`
        update category_quota set next_n = ${nextN} where category = ${category}
      `;
    }

    await tx`
      update ingest_batches
      set accepted = ${acceptedRows.length}, rejected = ${tx.json(rejected)}
      where batch_id = ${batchId}::uuid
    `;
  }).catch(async (e) => {
    // A failed batch is parked, not retried blindly: record the error so the
    // batch can be inspected and re-sent with the SAME batch_id (idempotent).
    console.error("ingest batch failed", batchId, e);
    try {
      await sql`
        update ingest_batches
        set rejected = ${sql.json({ _error: String((e as Error)?.message || e).slice(0, 2000) })}
        where batch_id = ${batchId}::uuid
      `;
    } catch {}
  });
}

async function drain(): Promise<void> {
  if (processing) return;
  processing = true;
  try {
    while (queue.length) {
      const batch = queue.shift()!;
      await processBatch(batch);
    }
  } finally {
    processing = false;
  }
}

const server = createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/health") {
    send(res, 200, { ok: true, pending: queue.length, workers: WORKERS });
    return;
  }
  if (req.method !== "POST" || req.url !== "/ingest") {
    send(res, 404, { error: "not found" });
    return;
  }
  const auth = req.headers.authorization || "";
  const provided = auth.startsWith("Bearer ") ? auth.slice(7) : req.headers["x-ingest-secret"];
  if (!secretMatches(typeof provided === "string" ? provided : undefined)) {
    send(res, 401, { error: "bad ingest secret" });
    return;
  }
  const batchId = req.headers["x-batch-id"];
  const agentId = req.headers["x-agent-id"];
  const category = req.headers["x-category"];
  const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const slugRe = /^[a-z0-9-]{1,80}$/;
  if (typeof batchId !== "string" || !uuidRe.test(batchId)) {
    send(res, 400, { error: "X-Batch-Id must be a UUID" });
    return;
  }
  if (typeof agentId !== "string" || agentId.trim().length === 0 || agentId.length > 120) {
    send(res, 400, { error: "X-Agent-Id is required" });
    return;
  }
  if (typeof category !== "string" || !slugRe.test(category)) {
    send(res, 400, { error: "X-Category must be a slug" });
    return;
  }
  if (typeof agentId === "string" && rateLimited(agentId)) {
    send(res, 429, { error: "per-agent rate limit; back off and retry" });
    return;
  }
  if (queue.length >= MAX_QUEUE_DEPTH) {
    send(res, 429, { error: "ingest queue full; back off and retry" });
    return;
  }
  let text: string;
  try {
    text = await readBody(req, MAX_BODY_BYTES);
  } catch {
    send(res, 413, { error: "batch body too large" });
    return;
  }
  const lines: IngestRow[] = [];
  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    try {
      const obj = JSON.parse(line) as Record<string, unknown>;
      const title = String(obj.title ?? "").trim();
      const body = String(obj.text ?? obj.body ?? "");
      lines.push({
        category,
        title,
        text: body,
        useCase: obj.useCase == null && obj.use_case == null ? null : String(obj.useCase ?? obj.use_case ?? ""),
        subTopic: obj.subTopic == null && obj.sub_topic == null ? null : String(obj.subTopic ?? obj.sub_topic ?? ""),
      });
    } catch {
      send(res, 400, { error: "body must be JSONL, one JSON object per line" });
      return;
    }
  }
  if (lines.length === 0 || lines.length > MAX_BATCH_ROWS) {
    send(res, 400, { error: `batch must have 1-${MAX_BATCH_ROWS} rows` });
    return;
  }
  // Idempotent retry: a batch_id already seen returns its first result.
  const existing = await existingBatch(batchId).catch(() => null);
  if (existing) {
    send(res, 200, { ...existing, status: "already-processed" });
    return;
  }
  try {
    await sql`
      insert into ingest_batches (batch_id, agent_id, category, received)
      values (${batchId}::uuid, ${agentId}, ${category}, ${lines.length})
      on conflict (batch_id) do nothing
    `;
  } catch (e) {
    console.error("ingest_batches insert", e);
    send(res, 500, { error: "could not record batch" });
    return;
  }
  queue.push({ batchId, agentId, category, lines });
  send(res, 202, { batch_id: batchId, received: lines.length, status: "queued" });
  void drain();
});

server.listen(PORT, () => {
  console.log(`ingest worker listening on :${PORT} (pool of ${WORKERS} workers; queue depth ${MAX_QUEUE_DEPTH})`);
  console.log(`wordCount sanity: ${wordCount("one two three")} (expect 3); extractSlots: ${JSON.stringify(extractSlots("do [thing] for [person]"))}`);
});
