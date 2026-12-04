// Ingest worker for aikitstart.com (publishing brief section 1a + 2-6).
// Standalone script — NOT part of the Next.js app bundle and NOT run by
// Vercel. Run it on demand (or from a GitHub Actions workflow) on a machine
// that can reach Neon. It is the only thing that writes prompts.
// There is NO new host or paid service: this script runs where you run it.
// If a permanently hosted worker is ever needed, that is a new host / paid
// service and needs Shenick's explicit yes first (brief section 9).
//
//   DATABASE_URL_UNPOOLED=... INGEST_SECRET=... npx tsx scripts/ingest-worker.ts [--port 8787]
//
// POST /ingest — headers: Authorization: Bearer $INGEST_SECRET,
//   X-Batch-Id: <uuid, one per batch, saved by the agent>,
//   X-Agent-Id: <agent id>, X-Category: <category slug>.
//   Body: one JSON object per line (JSONL), max 5,000 rows.
//   Each row: { title, body, use_case?, sub_topic?, is_free? }.
//   is_free is ignored: the worker assigns free/paid from the quota.
// GET /health — { ok: true, workers: N, queue: N }.
//
// Rules (brief sections 2-6):
// - Quality floor (2): body 25-60 words, title 3-15 words, one specific
//   output naming a format/length, a concrete constraint, 0-3 descriptive
//   [slots], no filler, professional line for health/money/legal.
// - Uniqueness gate (3): content_hash (SHA-256 of normalised body),
//   skeleton_hash (slots -> [], digits -> #), near-duplicate via exact
//   Jaccard >= 0.5 on the 5-word skeleton shingle sets, computed only for
//   pairs that share an LSH band (MinHash LSH: 20 values, 10 bands of 2;
//   candidates with estimate >= 0.2 are re-scored, highest first, capped
//   at 200 per new row). Adopted 3 Dec 2026 per Grok's decision on Issue
//   #15 comment 7366419012; never raise the threshold above 0.7.
//   One category is leased to ONE agent at a time
//   (pg_advisory_xact_lock(hashtext(category)) per transaction).
//   Never delete; retire with a reason. (The nightly sweep that re-checks
//   the last 24h and retires the LATER row is a separate scheduled job.)
// - Quotas (4): 25 free (sort 1-25) + 1,000 paid (sort 26-1025) = 1,025.
//   Numbers come from category_quota.next_n inside the transaction.
//   Categories come ONLY from the approved taxonomy: the category must
//   already exist in prompt_categories. The worker NEVER creates a category.
//   A new category is added to prompt_categories first (approved step),
//   then the worker can ingest prompts for it.
// - Idempotent retries (5): a batch_id is recorded ONLY when its
//   processing transaction commits. Re-sending the same batch_id returns
//   the stored result. A crash before commit leaves nothing behind, so a
//   retry re-processes cleanly. Insert uses ON CONFLICT (content_hash)
//   DO NOTHING. On 429/5xx the AGENT backs off (exponential, jitter, max
//   8 tries), then parks the batch file and reports it. Never re-send the
//   same content under a new batch_id.
// - Load safety (6): 500-5,000 rows per transaction; fixed worker count
//   (start 2-4); per-agent rate limit and max queue depth here. Do not use
//   --fast once live; do not rebuild the search index every wave.

import { timingSafeEqual } from "node:crypto";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import postgres from "postgres";
import {
  checkQuality,
  contentHash,
  dbSslFor,
  isNearDuplicate,
  lshBands,
  minhashSignature,
  normalizeBody,
  shingles,
  skeletonHash,
  skeletonText,
  type IngestRow,
} from "../lib/ingest";
import { groupForSlug } from "../lib/prompt-groups";

export const MAX_ROWS_PER_BATCH = 5_000;
export const MAX_QUEUE_DEPTH = 10;
export const RATE_LIMIT_PER_MINUTE = 5;
const MAX_WORKERS = Number(process.env.INGEST_WORKERS || 2);
const PORT = Number(process.argv.find((a) => a.startsWith("--port="))?.split("=")[1] || 8787);

function databaseUrl(): string {
  return (
    process.env.DATABASE_URL_UNPOOLED ||
    process.env.DATABASE_URL_NON_POOLING ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    ""
  );
}

const WORKER_CONNECTIONS = 2;
const sql = postgres(databaseUrl(), {
  max: WORKER_CONNECTIONS,
  prepare: false,
  ssl: dbSslFor(databaseUrl()),
  onnotice: () => {},
});

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function secretMatches(provided: string | undefined): boolean {
  const expected = process.env.INGEST_SECRET || "";
  if (!expected || !provided) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

const queueDepth = { value: 0 };
const rateByAgent = new Map<string, { windowStart: number; count: number }>();

function rateLimited(agentId: string): boolean {
  const now = Date.now();
  const entry = rateByAgent.get(agentId);
  if (!entry || now - entry.windowStart >= 60_000) {
    rateByAgent.set(agentId, { windowStart: now, count: 1 });
    return false;
  }
  if (entry.count >= RATE_LIMIT_PER_MINUTE) return true;
  entry.count++;
  return false;
}

type BatchResult = {
  batch_id: string;
  received: number;
  accepted: number;
  rejected: Record<string, number>;
  rejectedSamples: { row: number; reason: string }[];
};

// The JSONL row shape is { title, body, use_case?, sub_topic?, is_free? }
// (see the header above). IngestRow uses different field names
// (text, useCase, subTopic), so map them explicitly — never cast the raw
// JSON straight to IngestRow. A row with no body (or no title) is a bad
// line, not a prompt. `category` comes from the X-Category header, not
// the row; `is_free` is ignored (the worker assigns free/paid from quota).
function parseJsonl(text: string): { rows: IngestRow[]; badLines: number } {
  const rows: IngestRow[] = [];
  let badLines = 0;
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const obj = JSON.parse(trimmed) as Record<string, unknown>;
      const title = typeof obj.title === "string" ? obj.title.trim() : "";
      const body = typeof obj.body === "string" ? obj.body.trim() : "";
      if (!title || !body) {
        badLines++;
        continue;
      }
      rows.push({
        category: "",
        title,
        text: body,
        useCase: typeof obj.use_case === "string" ? obj.use_case : null,
        subTopic: typeof obj.sub_topic === "string" ? obj.sub_topic : null,
      });
    } catch {
      badLines++;
    }
  }
  return { rows, badLines };
}

// The category must already exist in prompt_categories (approved taxonomy,
// brief section 4). The worker NEVER creates a category. A new category is
// added to prompt_categories first, then the worker can ingest for it.
async function requireKnownCategory(category: string): Promise<void> {
  const [row] = await sql<{ slug: string }[]>`
    select slug from prompt_categories where slug = ${category} and parent_slug is not null
  `;
  if (!row) {
    throw Object.assign(new Error(`unknown-category: ${category} is not in prompt_categories`), {
      code: "unknown-category",
    });
  }
  const group = groupForSlug(category);
  if (!group) throw Object.assign(new Error(`no-group: ${category} has no group`), { code: "no-group" });
}

async function processBatch(
  batchId: string,
  agentId: string,
  category: string,
  rows: IngestRow[],
): Promise<BatchResult> {
  // Idempotent retry: if this batch_id already committed, return its stored
  // result. A batch row is written ONLY inside the processing transaction
  // (below), so a crash before commit leaves no row and a retry re-processes.
  const [existing] = await sql<{ accepted: number; rejected: Record<string, number> }[]>`
    select accepted, rejected from ingest_batches where batch_id = ${batchId}::uuid
  `;
  if (existing) {
    return {
      batch_id: batchId,
      received: rows.length,
      accepted: existing.accepted,
      rejected: existing.rejected as Record<string, number>,
      rejectedSamples: [],
    };
  }
  await requireKnownCategory(category);

  const rejected: Record<string, number> = {};
  const rejectedSamples: { row: number; reason: string }[] = [];
  const reject = (rowIndex: number, reason: string) => {
    rejected[reason] = (rejected[reason] || 0) + 1;
    if (rejectedSamples.length < 20) rejectedSamples.push({ row: rowIndex, reason });
  };

  // Quality floor + per-row hashes, computed before the transaction.
  type Prepared = {
    rowIndex: number;
    title: string;
    body: string;
    useCase: string;
    content: Buffer;
    skeleton: Buffer;
    sig: bigint[];
    skeletonShingles: string[];
  };
  const prepared: Prepared[] = [];
  const subTopicCounts = new Map<string, number>();
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const quality = checkQuality(row);
    if (!quality.ok) {
      reject(i, quality.reasons[0] ?? "quality-failed");
      continue;
    }
    // Sub-topic cap (brief section 2): no sub-topic gets more than 12 prompts.
    const sub = (row.subTopic || "").trim();
    if (sub) {
      const count = subTopicCounts.get(sub) || 0;
      if (count >= 12) {
        reject(i, "sub-topic-full");
        continue;
      }
      subTopicCounts.set(sub, count + 1);
    }
    const normalised = normalizeBody(row.text);
    const skeleton = skeletonText(normalised);
    const skeletonShingles = shingles(skeleton);
    prepared.push({
      rowIndex: i,
      title: row.title,
      body: row.text,
      useCase: row.useCase || "",
      content: contentHash(normalised),
      skeleton: skeletonHash(skeleton),
      sig: minhashSignature(skeletonShingles),
      skeletonShingles,
    });
  }

  // Everything below runs in ONE transaction (500-5,000 rows per
  // transaction, brief section 6). The advisory lock leases the category
  // to this agent. The ingest_batches row is written at the END of this
  // transaction, so a crash before commit leaves nothing behind.
  const result = await sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(hashtext(${category}))`;
    const [q0] = await tx<{ next_n: number }[]>`
      select next_n from category_quota where category = ${category} for update
    `;
    if (!q0) {
      await tx`
        insert into category_quota (category, target_free, target_paid, next_n)
        values (${category}, 25, 1000, 1)
        on conflict (category) do nothing
      `;
    }
    const [q] = await tx<{ next_n: number }[]>`
      select next_n from category_quota where category = ${category} for update
    `;
    let nextN = q.next_n;
    // Exact + skeleton duplicates already in the library. Decode the
    // parameter to bytea (do NOT wrap the indexed column in encode(), or
    // the lookup seq-scans while holding the category advisory lock).
    const contentHexes = prepared.map((p) => p.content.toString("hex"));
    const skeletonHexes = prepared.map((p) => p.skeleton.toString("hex"));
    const existingContent = new Set(
      (await tx<{ h: string }[]>`select encode(content_hash, 'hex') as h from prompts where content_hash = any(array(select decode(x, 'hex') from unnest(${contentHexes}::text[]) x))`).map(
        (r) => r.h,
      ),
    );
    const existingSkeleton = new Set(
      (await tx<{ h: string }[]>`select encode(skeleton_hash, 'hex') as h from prompts where not retired and skeleton_hash = any(array(select decode(x, 'hex') from unnest(${skeletonHexes}::text[]) x))`).map(
        (r) => r.h,
      ),
    );
    // Near-duplicates (E2): rows sharing any LSH band with a new prompt.
    // Join on the (band, bucket) PAIRS (unnest pairs them up), not on
    // band = any(...) and bucket = any(...) separately, which would match
    // a band from one prompt with a bucket from another. The query also
    // returns the candidate body and the matched band, so a new row is
    // only re-scored against candidates it actually shares a band with.
    const nearIds = new Set<string>();
    const bandPairs: { band: number; bucket: bigint }[] = [];
    for (const p of prepared) for (const b of lshBands(p.sig)) bandPairs.push(b);
    if (bandPairs.length) {
      const bands = bandPairs.map((b) => b.band);
      // postgres.js types do not accept bigint[] as a template parameter,
      // so pass the buckets as text and cast to bigint[] in SQL.
      const buckets = bandPairs.map((b) => b.bucket.toString());
      const candRows = await tx<{ prompt_id: string; minhash: bigint[]; body: string; band: number; bucket: bigint }[]>`
        select p.id::text as prompt_id, p.minhash, p.body, l.band, l.bucket from prompts p
        join prompt_lsh l on l.prompt_id = p.id
        join unnest(${bands}::smallint[], ${buckets}::bigint[]) as q(band, bucket)
          on l.band = q.band and l.bucket = q.bucket
        where not p.retired
      `;
      // Dedupe candidates by prompt id; map each (band, bucket) to the
      // candidate ids that share it, so each new row only sees its own
      // LSH candidates. Bodies are shingled lazily (and memoised) — only
      // for candidates that pass the MinHash estimate pre-filter.
      const candById = new Map<string, { sig: bigint[]; body: string }>();
      const candIdsByBand = new Map<string, Set<string>>();
      for (const r of candRows) {
        if (!candById.has(r.prompt_id)) candById.set(r.prompt_id, { sig: r.minhash, body: r.body });
        const key = `${r.band}:${r.bucket.toString()}`;
        let ids = candIdsByBand.get(key);
        if (!ids) {
          ids = new Set<string>();
          candIdsByBand.set(key, ids);
        }
        ids.add(r.prompt_id);
      }
      const candShingleCache = new Map<string, string[]>();
      const candShingles = (id: string, body: string): string[] => {
        let s = candShingleCache.get(id);
        if (!s) {
          s = shingles(skeletonText(normalizeBody(body)));
          candShingleCache.set(id, s);
        }
        return s;
      };
      for (const p of prepared) {
        const candIds = new Set<string>();
        for (const b of lshBands(p.sig)) {
          for (const id of candIdsByBand.get(`${b.band}:${b.bucket.toString()}`) || []) candIds.add(id);
        }
        if (!candIds.size) continue;
        const candidates = [...candIds].map((id) => {
          const c = candById.get(id)!;
          return { sig: c.sig, shingles: () => candShingles(id, c.body) };
        });
        if (isNearDuplicate(p.sig, p.skeletonShingles, candidates)) {
          nearIds.add(p.content.toString("hex"));
        }
      }
    }
    // In-batch near-duplicates (E2): two new prompts in the same batch that
    // share an LSH band. The later one is rejected if the exact Jaccard of
    // their 5-word skeleton shingle sets is >= NEAR_DUPLICATE_JACCARD
    // (same rule as the library check above).
    const bandToIdx = new Map<string, number[]>();
    prepared.forEach((p, i) => {
      for (const b of lshBands(p.sig)) {
        const key = `${b.band}:${b.bucket.toString()}`;
        const arr = bandToIdx.get(key);
        if (arr) arr.push(i);
        else bandToIdx.set(key, [i]);
      }
    });
    for (let i = 0; i < prepared.length; i++) {
      const p = prepared[i];
      const earlier = new Set<number>();
      for (const b of lshBands(p.sig)) {
        for (const j of bandToIdx.get(`${b.band}:${b.bucket.toString()}`) || []) {
          if (j < i) earlier.add(j);
        }
      }
      if (!earlier.size) continue;
      const candidates = [...earlier].map((j) => ({
        sig: prepared[j].sig,
        shingles: () => prepared[j].skeletonShingles,
      }));
      if (isNearDuplicate(p.sig, p.skeletonShingles, candidates)) {
        nearIds.add(p.content.toString("hex"));
      }
    }
    // Allocate sort numbers from the quota, in order.
    // sort 1-25 are free (the best ones, first), 26-1025 paid.
    type Accepted = {
      title: string;
      body: string;
      useCase: string;
      isFree: boolean;
      sortKey: number;
      publicId: string;
      content: Buffer;
      skeleton: Buffer;
      sig: bigint[];
    };
    const acceptedRows: Accepted[] = [];
    const seenContent = new Set<string>();
    const seenSkeleton = new Set<string>();
    for (const p of prepared) {
      const hex = p.content.toString("hex");
      const skelHex = p.skeleton.toString("hex");
      if (existingContent.has(hex) || seenContent.has(hex)) {
        reject(p.rowIndex, "duplicate-content");
        continue;
      }
      if (existingSkeleton.has(skelHex) || seenSkeleton.has(skelHex)) {
        reject(p.rowIndex, "duplicate-skeleton");
        continue;
      }
      if (nearIds.has(hex)) {
        reject(p.rowIndex, "near-duplicate");
        continue;
      }
      if (nextN > 1025) {
        reject(p.rowIndex, "category-full");
        continue;
      }
      seenContent.add(hex);
      seenSkeleton.add(skelHex);
      acceptedRows.push({
        title: p.title,
        body: p.body,
        useCase: p.useCase,
        isFree: nextN <= 25,
        sortKey: nextN,
        publicId: `${category}-${String(nextN).padStart(5, "0")}`,
        content: p.content,
        skeleton: p.skeleton,
        sig: p.sig,
      });
      nextN++;
    }
    if (acceptedRows.length) {
      const publicIds = acceptedRows.map((r) => r.publicId);
      const titles = acceptedRows.map((r) => r.title);
      const bodies = acceptedRows.map((r) => r.body);
      const useCases = acceptedRows.map((r) => r.useCase);
      const sortKeys = acceptedRows.map((r) => r.sortKey);
      // Hashes as hex text[], decoded to bytea in SQL — postgres.js cannot
      // pass a Buffer[] as a bytea[] parameter.
      const contents = acceptedRows.map((r) => r.content.toString("hex"));
      const skeletons = acceptedRows.map((r) => r.skeleton.toString("hex"));
      // MinHash: unnest() on a 2-D array returns every scalar, not one row
      // per signature. Pass each signature as a text array literal and cast
      // it to bigint[] per row.
      const minhashLiterals = acceptedRows.map((r) => `{${r.sig.map((v) => v.toString()).join(",")}}`);
      const inserted = await tx<{ id: string; public_id: string }[]>`
        insert into prompts
          (public_id, category, title, body, use_case, is_free, sort_key, content_hash, skeleton_hash, minhash, source_agent, batch_id)
        select unnest(${publicIds}::text[]),
               ${category},
               unnest(${titles}::text[]),
               unnest(${bodies}::text[]),
               unnest(${useCases}::text[]),
               (unnest(${sortKeys}::int[]) <= 25),
               unnest(${sortKeys}::int[]),
               decode(unnest(${contents}::text[]), 'hex'),
               decode(unnest(${skeletons}::text[]), 'hex'),
               (unnest(${minhashLiterals}::text[]))::bigint[],
               ${agentId},
               ${batchId}::uuid
        on conflict (content_hash) do nothing
        returning id::text as id, public_id
      `;
      if (inserted.length) {
        const byPublicId = new Map(acceptedRows.map((r) => [r.publicId, r]));
        const bandArr: number[] = [];
        const bucketArr: string[] = [];
        const pidArr: string[] = [];
        for (const r of inserted) {
          const acc = byPublicId.get(r.public_id);
          if (!acc) continue;
          for (const b of lshBands(acc.sig)) {
            bandArr.push(b.band);
            bucketArr.push(b.bucket.toString());
            pidArr.push(r.id);
          }
        }
        if (bandArr.length) {
          await tx`
            insert into prompt_lsh (band, bucket, prompt_id)
            select unnest(${bandArr}::smallint[]), unnest(${bucketArr}::bigint[]), unnest(${pidArr}::bigint[])
          `;
        }
      }
    }
    await tx`
      update category_quota set next_n = ${nextN} where category = ${category}
    `;
    // Record the batch ONLY here, inside the same transaction. If this
    // transaction commits, the batch is done and a retry returns this row.
    // If it rolls back, no batch row exists and a retry re-processes.
    await tx`
      insert into ingest_batches (batch_id, agent_id, category, received, accepted, rejected)
      values (${batchId}::uuid, ${agentId}, ${category}, ${rows.length}, ${acceptedRows.length}, ${JSON.stringify(rejected)}::jsonb)
    `;
    return {
      batch_id: batchId,
      received: rows.length,
      accepted: acceptedRows.length,
      rejected,
      rejectedSamples,
    };
  });
  return result;
}

function send(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => {
      chunks.push(c);
      if (Buffer.concat(chunks).length > 20 * 1024 * 1024) reject(new Error("body too large"));
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

const server = createServer(async (req, res) => {
  try {
    if (req.method === "GET" && req.url === "/health") {
      send(res, 200, { ok: true, workers: MAX_WORKERS, queue: queueDepth.value });
      return;
    }
    if (req.method !== "POST" || req.url !== "/ingest") {
      send(res, 404, { error: "not found" });
      return;
    }
    if (queueDepth.value >= MAX_QUEUE_DEPTH) {
      send(res, 429, { error: "queue full, retry later" });
      return;
    }
    const auth = req.headers.authorization || "";
    const secret = auth.startsWith("Bearer ") ? auth.slice(7) : undefined;
    if (!secretMatches(secret)) {
      send(res, 401, { error: "bad ingest secret" });
      return;
    }
    const batchId = req.headers["x-batch-id"];
    const agentId = req.headers["x-agent-id"];
    const category = req.headers["x-category"];
    if (typeof batchId !== "string" || !UUID_RE.test(batchId)) {
      send(res, 400, { error: "X-Batch-Id must be a UUID" });
      return;
    }
    if (typeof agentId !== "string" || !agentId.trim()) {
      send(res, 400, { error: "X-Agent-Id is required" });
      return;
    }
    if (typeof category !== "string" || !category.trim()) {
      send(res, 400, { error: "X-Category is required" });
      return;
    }
    if (rateLimited(agentId)) {
      send(res, 429, { error: "rate limited for this agent, retry later" });
      return;
    }
    queueDepth.value++;
    try {
      const text = await readBody(req);
      const { rows, badLines } = parseJsonl(text);
      if (badLines > 0) {
        send(res, 400, { error: `${badLines} line(s) are not valid JSON objects` });
        return;
      }
      if (!rows.length) {
        send(res, 400, { error: "empty batch" });
        return;
      }
      if (rows.length > MAX_ROWS_PER_BATCH) {
        send(res, 400, { error: `batch too large: ${rows.length} rows, max ${MAX_ROWS_PER_BATCH}` });
        return;
      }
      const result = await processBatch(batchId, agentId, category, rows);
      send(res, 200, result);
    } finally {
      queueDepth.value--;
    }
  } catch (e) {
    const err = e as { code?: string; message?: string };
    if (err.code === "unknown-category" || err.code === "no-group") {
      send(res, 400, { error: err.message });
      return;
    }
    console.error(e);
    send(res, 500, { error: "ingest failed" });
  }
});

server.listen(PORT, () => {
  console.log(`ingest worker listening on :${PORT} (workers=${MAX_WORKERS}, max ${WORKER_CONNECTIONS} db connections each)`);
});
