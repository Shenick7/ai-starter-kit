// Ingest core shared by the Vercel ingest route (app/api/ingest/route.ts)
// and the ingest cron (app/api/cron/ingest/route.ts).
//
// MOVED VERBATIM from scripts/ingest-worker.ts (main head 02d99787):
// processBatch, requireKnownCategory, parseJsonl, secretMatches, the
// per-agent rate limit, the queue-depth guard, and the batch constants are
// copied word-for-word from the worker. The ONLY changes are that the
// postgres client is a parameter (Sql) instead of the worker's module-level
// client, and the one internal call inside processBatch passes it through
// (requireKnownCategory(sql, category)). The function BODIES are otherwise
// identical — verified by diffing this file against
// scripts/ingest-worker.ts.
//
// There are TWO copies of processBatch: this one (the live path, used by
// the Vercel route/cron) and the worker's own (the legacy standalone
// path). The legacy worker was already behind this file (it has no
// chunked candidate fetch and no hot-bucket handling) and is not the
// campaign path. The 8 December 2026 gates — masked skeleton, hot-bucket
// sample, in-batch 3-word Jaccard, and the batch-level rejects — live here.
//
// The near-duplicate gate (NEAR_DUPLICATE_JACCARD in lib/ingest.ts) is exact
// Jaccard >= 0.5 on the 5-word skeleton shingle sets, computed only for
// pairs that share an LSH band (E2 in the third Jaccard check, adopted
// 3 Dec 2026 per Grok's decision on Issue #15 comment 7366419012).
// Candidates with a MinHash estimate >= 0.2 are re-scored, highest first,
// capped at 200 per new row. Never raise the threshold above 0.7.
// From 8 December 2026 the Jaccard skeleton also masks the category name,
// slug words, and subtopic tokens. MinHash itself stays on the older
// slot-and-digit skeleton so bands still meet prompts already counted.
// Hot buckets are sampled at HOT_PAIR_SAMPLE instead of skipped.
import "server-only";

import { timingSafeEqual } from "node:crypto";
import type postgres from "postgres";
import {
  checkQuality,
  contentHash,
  isNearDuplicate,
  jaccardEstimate,
  lshBands,
  maskTermsFor,
  minhashSignature,
  NEAR_DUPLICATE_RESCORE_ESTIMATE,
  normalizeBody,
  shingles,
  skeletonHash,
  skeletonText,
  type IngestRow,
} from "./ingest";
import {
  acceptFreeSlot,
  analyzePrompts,
  freeSlotRejectReason,
  freeSlotStateFrom,
  inBatchNearDuplicateFlags,
  maskedTrigrams,
  type FreeSlotState,
} from "./quality-batch";
import { groupForSlug } from "./prompt-groups";

export type Sql = ReturnType<typeof postgres>;
export type { IngestRow };

export const MAX_ROWS_PER_BATCH = 5_000;
export const MAX_QUEUE_DEPTH = 10;
export const RATE_LIMIT_PER_MINUTE = 5;

// Step-A candidate cap (unchanged) and the chunk size for the candidate
// fetch (Issue #15 comments 7473696039 / 7478881507). MAX_CANDIDATES is
// applied in JS after chunks are merged newest-prompt-id first. It is
// not a SQL literal.
export const MAX_CANDIDATES = 5_000;
export const STEP_A_PAIRS_PER_CHUNK = 1_500;
// A (band, bucket) with more rows than this is hot: the probe reads
// HOT_PAIR_ROW_LIMIT + 1 index entries and stops. Hot pairs are not
// skipped. Each is sampled at HOT_PAIR_SAMPLE index entries with no
// ORDER BY, so the index scan stops early. The sample is the first
// entries in prompt_lsh_lookup, not a uniform draw and not guaranteed
// to be the newest rows. Ordering a hot bucket by prompt_id would read
// the whole bucket (the index is only (band, bucket)).
export const HOT_PAIR_ROW_LIMIT = 200;
export const HOT_PAIR_SAMPLE = 200;
export const STEP_A_PER_PAIR_CAP = HOT_PAIR_ROW_LIMIT;
// A chunk that hits statement_timeout is halved and retried. A timeout
// on a chunk at or below this size fails the batch.
export const STEP_A_MIN_CHUNK = 100;

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function secretMatches(provided: string | undefined): boolean {
  const expected = process.env.INGEST_SECRET || "";
  if (!expected || !provided) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export const queueDepth = { value: 0 };
const rateByAgent = new Map<string, { windowStart: number; count: number }>();

export function rateLimited(agentId: string): boolean {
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

export type BatchResult = {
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
export function parseJsonl(text: string): { rows: IngestRow[]; badLines: number } {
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


// The ingest queue stores a batch's rows as a JSON array
// ([{ title, body, use_case?, sub_topic? }]). Validate them with the same
// rules as parseJsonl: a row with no title or no body is a bad line, not a
// prompt. `category` comes from the queue row, not the JSON; `is_free` is
// ignored (the worker assigns free/paid from the quota).
export function rowsFromJson(value: unknown): { rows: IngestRow[]; badLines: number } {
  const rows: IngestRow[] = [];
  let badLines = 0;
  if (!Array.isArray(value)) return { rows, badLines: 1 };
  for (const item of value) {
    const obj = (item || {}) as Record<string, unknown>;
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
  }
  return { rows, badLines };
}

// The category must already exist in prompt_categories (approved taxonomy,
// brief section 4). The worker NEVER creates a category. A new category is
// added to prompt_categories first, then the worker can ingest for it.
// Returns the display name so the skeleton can mask it. One primary-key read.
export async function requireKnownCategory(sql: Sql, category: string): Promise<{ slug: string; name: string }> {
  const [row] = await sql<{ slug: string; name: string }[]>`
    select slug, name from prompt_categories where slug = ${category} and parent_slug is not null
  `;
  if (!row) {
    throw Object.assign(new Error(`unknown-category: ${category} is not in prompt_categories`), {
      code: "unknown-category",
    });
  }
  const group = groupForSlug(category);
  if (!group) throw Object.assign(new Error(`no-group: ${category} has no group`), { code: "no-group" });
  return { slug: row.slug, name: row.name || "" };
}

type BandPair = { band: number; bucket: bigint };
type CandRow = { prompt_id: string; minhash: bigint[]; band: number; bucket: bigint };

function pairKey(band: unknown, bucket: unknown): string {
  return `${Number(band)}:${String(bucket)}`;
}

function pairArrays(pairs: BandPair[]): { bands: number[]; buckets: string[] } {
  return {
    bands: pairs.map((b) => b.band),
    buckets: pairs.map((b) => b.bucket.toString()),
  };
}

// Postgres cancels the statement with this message when statement_timeout
// fires (SQLSTATE 57014). A user cancel uses the same SQLSTATE and a
// different message, and must not be retried.
function isStatementTimeout(err: unknown): boolean {
  if (!err || typeof err !== "object" || !("message" in err)) return false;
  const message = (err as { message: unknown }).message;
  return typeof message === "string" && message.includes("canceling statement due to statement timeout");
}

// Fetch distinct (band, bucket) pairs. newestFirst keeps the newest
// prompt ids (fine for a cold pair, which has at most HOT_PAIR_ROW_LIMIT
// rows). A hot sample must NOT order by prompt_id: that sort reads the
// whole bucket. Limit alone stops the index scan after HOT_PAIR_SAMPLE hits.
async function fetchPairRows(
  tx: postgres.TransactionSql,
  pairs: BandPair[],
  limit: number,
  newestFirst: boolean,
): Promise<CandRow[]> {
  if (!pairs.length) return [];
  const { bands, buckets } = pairArrays(pairs);
  if (newestFirst) {
    return tx<CandRow[]>`
      select p.id::text as prompt_id, p.minhash, s.band, s.bucket
      from (
        select distinct band, bucket
        from unnest(${bands}::smallint[], ${buckets}::bigint[]) as u(band, bucket)
      ) as q(band, bucket)
      cross join lateral (
        select l.prompt_id, l.band, l.bucket
        from prompt_lsh l
        where l.band = q.band and l.bucket = q.bucket
        order by l.prompt_id desc
        limit ${limit}
      ) s
      join prompts p on p.id = s.prompt_id
      where not p.retired
    `;
  }
  return tx<CandRow[]>`
    select p.id::text as prompt_id, p.minhash, s.band, s.bucket
    from (
      select distinct band, bucket
      from unnest(${bands}::smallint[], ${buckets}::bigint[]) as u(band, bucket)
    ) as q(band, bucket)
    cross join lateral (
      select l.prompt_id, l.band, l.bucket
      from prompt_lsh l
      where l.band = q.band and l.bucket = q.bucket
      limit ${limit}
    ) s
    join prompts p on p.id = s.prompt_id
    where not p.retired
  `;
}

// Probe + fetch for one chunk. Distinct pairs only: a shared template
// repeats the same (band, bucket) once per new row, and each extra copy
// would re-walk the same index range. Hot pairs are sampled, not skipped.
async function probeAndFetch(
  tx: postgres.TransactionSql,
  pairs: BandPair[],
): Promise<{ rows: CandRow[]; sampled: string[] }> {
  const { bands, buckets } = pairArrays(pairs);
  const hotRows = await tx<{ band: number; bucket: string }[]>`
    select q.band::int as band, q.bucket::text as bucket
    from (
      select distinct band, bucket
      from unnest(${bands}::smallint[], ${buckets}::bigint[]) as u(band, bucket)
    ) as q(band, bucket)
    cross join lateral (
      select count(*)::int as n
      from (
        select 1
        from prompt_lsh l
        where l.band = q.band and l.bucket = q.bucket
        limit ${HOT_PAIR_ROW_LIMIT + 1}
      ) hit
    ) c
    where c.n > ${HOT_PAIR_ROW_LIMIT}
  `;
  const hot = new Set(hotRows.map((r) => pairKey(r.band, r.bucket)));
  const kept: BandPair[] = [];
  const sampledPairs: BandPair[] = [];
  const sampled = new Set<string>();
  for (const p of pairs) {
    const key = pairKey(p.band, p.bucket);
    if (hot.has(key)) {
      if (!sampled.has(key)) sampledPairs.push(p);
      sampled.add(key);
    } else kept.push(p);
  }
  const keptRows = await fetchPairRows(tx, kept, STEP_A_PER_PAIR_CAP, true);
  const hotRowsFetched = await fetchPairRows(tx, sampledPairs, HOT_PAIR_SAMPLE, false);
  return { rows: keptRows.concat(hotRowsFetched), sampled: [...sampled] };
}

// statement_timeout aborts the surrounding transaction. The chunk runs
// inside a savepoint so a timeout rolls back only that attempt; the
// halves then run as their own savepoints. At or below STEP_A_MIN_CHUNK
// the timeout is fatal.
async function loadCandidateChunk(
  tx: postgres.TransactionSql,
  pairs: BandPair[],
  onTimeout: (pairCount: number) => void,
): Promise<{ rows: CandRow[]; sampled: string[] }> {
  try {
    return await tx.savepoint((sp) => probeAndFetch(sp, pairs));
  } catch (err) {
    if (!isStatementTimeout(err) || pairs.length <= STEP_A_MIN_CHUNK) throw err;
    onTimeout(pairs.length);
    const mid = Math.floor(pairs.length / 2);
    const left = await loadCandidateChunk(tx, pairs.slice(0, mid), onTimeout);
    const right = await loadCandidateChunk(tx, pairs.slice(mid), onTimeout);
    return { rows: left.rows.concat(right.rows), sampled: left.sampled.concat(right.sampled) };
  }
}

export async function processBatch(
  sql: Sql,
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
  const categoryRow = await requireKnownCategory(sql, category);
  const categoryName = categoryRow.name || "";

  const rejected: Record<string, number> = {};
  const rejectedSamples: { row: number; reason: string }[] = [];
  const reject = (rowIndex: number, reason: string) => {
    rejected[reason] = (rejected[reason] || 0) + 1;
    if (rejectedSamples.length < 20) rejectedSamples.push({ row: rowIndex, reason });
  };

  // Quality floor + per-row hashes, computed before the transaction.
  // MinHash stays on the slot-and-digit skeleton so LSH bands still meet
  // prompts counted before 8 December 2026. The stored skeleton hash and
  // the exact Jaccard both use the masked skeleton, so a category-name or
  // subtopic swap collides.
  type Prepared = {
    rowIndex: number;
    title: string;
    body: string;
    useCase: string;
    subTopic: string | null;
    content: Buffer;
    skeleton: Buffer;
    sig: bigint[];
    skeletonShingles: string[];
    trigrams: string[];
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
    const plain = skeletonText(normalised);
    const mask = maskTermsFor({
      categorySlug: category,
      categoryName,
      subTopic: row.subTopic,
      title: row.title,
    });
    const masked = skeletonText(normalised, mask);
    const plainShingles = shingles(plain);
    prepared.push({
      rowIndex: i,
      title: row.title,
      body: row.text,
      useCase: row.useCase || "",
      subTopic: row.subTopic ?? null,
      content: contentHash(normalised),
      skeleton: skeletonHash(masked),
      sig: minhashSignature(plainShingles),
      skeletonShingles: shingles(masked),
      trigrams: maskedTrigrams(row.text, mask),
    });
  }

  // Batch-level rejects that do not need the database: repeated sentences,
  // disclaimer floods, and off-topic disclaimers. Free-slot entity and
  // subtopic checks run inside the transaction, once next_n is known.
  const batchQuality = analyzePrompts(
    category,
    categoryName,
    prepared.map((p) => ({ title: p.title, text: p.body, subTopic: p.subTopic, free: false })),
  );
  const preReject = new Map<number, string>();
  prepared.forEach((p, i) => {
    const reason = batchQuality.rejectReason[i];
    if (reason) preReject.set(p.rowIndex, reason);
  });
  const trigramFlags = inBatchNearDuplicateFlags(prepared.map((p) => p.trigrams));
  const trigramDup = new Set<number>();
  prepared.forEach((p, i) => {
    if (trigramFlags[i]) trigramDup.add(p.rowIndex);
  });

  // Everything below runs in ONE transaction (500-5,000 rows per
  // transaction, brief section 6). The advisory lock leases the category
  // to this agent. The ingest_batches row is written at the END of this
  // transaction, so a crash before commit leaves nothing behind.
  const result = await sql.begin(async (tx) => {
    // Fail fast (Issue #15 comment 7462090384): a slow statement errors as
    // a handled 500 and the row is retried, instead of the whole function
    // being killed at 60s and leaving the row 'processing' for 15 minutes.
    await tx`set local statement_timeout = '20s'`;
    // Per-batch phase timings (ms), logged once at the end of the batch.
    // No prompt text is logged.
    let candidateMs = 0;
    let bodyMs = 0;
    let insertMs = 0;
    let candidateCount = 0;
    const hotPairKeys = new Set<string>();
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
    // Free-slot rules only while this category is still filling sort keys
    // 1..25. One indexed read of those rows (category, is_free, sort_key).
    // Paid-only batches skip it. Diversity is not allowed to block a free
    // set that already cannot reach 12 distinct subtopics; the scan flags
    // those categories instead of stalling the fill.
    let freeState: FreeSlotState | null = null;
    const categoryMask = maskTermsFor({ categorySlug: category, categoryName });
    if (nextN <= 25) {
      const existingFree = await tx<{ title: string; body: string }[]>`
        select title, body
        from prompts
        where category = ${category} and is_free = true and retired = false
        order by sort_key, id
        limit 25
      `;
      freeState = freeSlotStateFrom(
        existingFree.map((r) => ({ title: r.title, text: r.body, free: true })),
        categoryMask,
      );
    }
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
    // a band from one prompt with a bucket from another.
    //
    // TWO-STEP candidate fetch (OOM fix, Issue #15 comment 7452009405):
    // step A selects ONLY id + MinHash signature (+ band/bucket) — never
    // the body. The old query selected p.body for every prompt in every
    // matching bucket, which pulled whole prompt bodies into memory and
    // OOMed the cron once buckets grew. Step B fetches the body only for
    // candidate ids that pass the MinHash estimate pre-filter, so exact
    // Jaccard is computed on a small set. The gate itself is unchanged:
    // estimate >= NEAR_DUPLICATE_RESCORE_ESTIMATE, then exact Jaccard >=
    // NEAR_DUPLICATE_JACCARD (0.50) on the 5-word skeleton shingle sets.
    const nearIds = new Set<string>();
    const bandPairs: { band: number; bucket: bigint }[] = [];
    // Rows already rejected in memory (boilerplate, off-topic disclaimer,
    // or an in-batch 3-word near-duplicate) do not need a library lookup.
    for (const p of prepared) {
      if (preReject.has(p.rowIndex) || trigramDup.has(p.rowIndex)) continue;
      for (const b of lshBands(p.sig)) bandPairs.push(b);
    }
    if (bandPairs.length) {
      // Step A: id + signature only, newest candidates first, capped at
      // 5,000 rows per batch. If the cap is hit the gate only sees the
      // newest candidates; log a warning so a saturated bucket is visible
      // instead of silently truncated.
      //
      // CHUNKED (Issue #15 comments 7473696039 / 7478881507): one
      // statement over all ~10,250 pairs on a complaint-family batch
      // joined ~17M prompt_lsh rows and needed ~380s. Chunks of
      // ~1,500 pairs give each statement its own 20s statement_timeout.
      //
      // HOT PAIRS: those batches are built from shared templates, so a
      // (band, bucket) holds far more than HOT_PAIR_ROW_LIMIT prompt_lsh
      // rows. The index is only (band, bucket), so ORDER BY prompt_id
      // LIMIT still reads the whole bucket. The probe stops after
      // HOT_PAIR_ROW_LIMIT + 1 index hits and marks those pairs hot.
      // From 8 December 2026 a hot pair is sampled at HOT_PAIR_SAMPLE
      // index entries with no sort, instead of being skipped. The sample
      // is not a uniform draw and is not guaranteed to be the newest rows.
      // Cold pairs are still fetched newest prompt_id first, at most
      // STEP_A_PER_PAIR_CAP ids each. Exact content-hash and skeleton-hash
      // dedupe still run, and the in-batch 3-word check does not use
      // prompt_lsh. DISTINCT matters because every new row of a shared
      // template repeats the same pairs.
      //
      // Chunks merge, sort newest first, and keep MAX_CANDIDATES. Normal
      // batches sit near one row per pair, so the probe keeps them and
      // the per-pair cap does not truncate them.
      //
      // A chunk that still hits statement_timeout rolls back to a
      // savepoint (a timeout aborts the transaction otherwise) and
      // retries each half, down to STEP_A_MIN_CHUNK. A timeout on a
      // chunk that small fails the batch.
      const candStart = Date.now();
      const mergedRows: CandRow[] = [];
      for (let start = 0; start < bandPairs.length; start += STEP_A_PAIRS_PER_CHUNK) {
        const chunk = bandPairs.slice(start, start + STEP_A_PAIRS_PER_CHUNK);
        const { rows: chunkRows, sampled } = await loadCandidateChunk(tx, chunk, (pairCount) => {
          console.warn("ingest lsh chunk timed out; halving", {
            batch_id: batchId,
            category,
            pairs: pairCount,
          });
        });
        for (const key of sampled) hotPairKeys.add(key);
        mergedRows.push(...chunkRows);
      }
      // Newest first across chunks, then the same 5,000 cap as before.
      // Prompt ids are bigint sequence values; compare numerically.
      mergedRows.sort((a, b) => {
        const ai = BigInt(a.prompt_id);
        const bi = BigInt(b.prompt_id);
        return ai > bi ? -1 : ai < bi ? 1 : 0;
      });
      const candRows = mergedRows.slice(0, MAX_CANDIDATES);
      candidateMs = Date.now() - candStart;
      candidateCount = candRows.length;
      if (mergedRows.length > MAX_CANDIDATES) {
        console.warn("ingest lsh candidate cap hit", {
          batch_id: batchId,
          category,
          candidates: candRows.length,
        });
      }
      // Dedupe candidates by prompt id; map each (band, bucket) to the
      // candidate ids that share it, so each new row only sees its own
      // LSH candidates.
      const candSigById = new Map<string, bigint[]>();
      const candIdsByBand = new Map<string, Set<string>>();
      for (const r of candRows) {
        if (!candSigById.has(r.prompt_id)) candSigById.set(r.prompt_id, r.minhash);
        const key = `${r.band}:${r.bucket.toString()}`;
        let ids = candIdsByBand.get(key);
        if (!ids) {
          ids = new Set<string>();
          candIdsByBand.set(key, ids);
        }
        ids.add(r.prompt_id);
      }
      // MinHash estimate pre-filter (cheap, signature-only): for each new
      // row, keep only the candidates sharing a band whose estimate is
      // >= NEAR_DUPLICATE_RESCORE_ESTIMATE. Bodies are fetched (step B)
      // only for ids that pass for at least one new row.
      const passingIds = new Set<string>();
      const candIdsPerRow = new Map<number, Set<string>>();
      for (let pi = 0; pi < prepared.length; pi++) {
        const p = prepared[pi];
        const candIds = new Set<string>();
        for (const b of lshBands(p.sig)) {
          for (const id of candIdsByBand.get(`${b.band}:${b.bucket.toString()}`) || []) candIds.add(id);
        }
        if (!candIds.size) continue;
        const passing = new Set<string>();
        for (const id of candIds) {
          const sig = candSigById.get(id);
          if (sig && jaccardEstimate(p.sig, sig) >= NEAR_DUPLICATE_RESCORE_ESTIMATE) {
            passing.add(id);
            passingIds.add(id);
          }
        }
        if (passing.size) candIdsPerRow.set(pi, passing);
      }
      // Step B: fetch bodies only for ids that passed the estimate.
      // Title and category let the rescore mask the same kind of topic
      // words the new row masked, so a swapped name collides.
      const candBodyById = new Map<string, { body: string; title: string; category: string }>();
      if (passingIds.size) {
        const passingIdList = [...passingIds];
        const bodyStart = Date.now();
        const bodyRows = await tx<{ prompt_id: string; body: string; title: string; category: string }[]>`
          select id::text as prompt_id, body, title, category from prompts where id = any(${passingIdList}::bigint[])
        `;
        bodyMs = Date.now() - bodyStart;
        for (const r of bodyRows) candBodyById.set(r.prompt_id, { body: r.body, title: r.title || "", category: r.category || "" });
      }
      // Bodies are shingled lazily (and memoised) — only for candidates
      // that pass the MinHash estimate pre-filter. Jaccard uses the masked
      // skeleton; the MinHash estimate above still uses the unmasked signature.
      const candShingleCache = new Map<string, string[]>();
      const candShingles = (id: string): string[] => {
        let s = candShingleCache.get(id);
        if (!s) {
          const row = candBodyById.get(id);
          const cat = row?.category || category;
          s = shingles(
            skeletonText(
              normalizeBody(row?.body ?? ""),
              maskTermsFor({
                categorySlug: cat,
                categoryName: cat === category ? categoryName : "",
                title: row?.title ?? "",
              }),
            ),
          );
          candShingleCache.set(id, s);
        }
        return s;
      };
      for (const [pi, passing] of candIdsPerRow) {
        const p = prepared[pi];
        const candidates = [...passing].map((id) => ({
          sig: candSigById.get(id)!,
          shingles: () => candShingles(id),
        }));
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
      if (preReject.has(p.rowIndex) || trigramDup.has(p.rowIndex)) continue;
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
      const qualityReason = preReject.get(p.rowIndex);
      if (qualityReason) {
        reject(p.rowIndex, qualityReason);
        continue;
      }
      if (trigramDup.has(p.rowIndex) || nearIds.has(hex)) {
        reject(p.rowIndex, "near-duplicate");
        continue;
      }
      if (freeState && nextN <= 25) {
        const freeReason = freeSlotRejectReason(
          freeState,
          { title: p.title, text: p.body, subTopic: p.subTopic },
          nextN,
          categoryMask,
        );
        if (freeReason) {
          reject(p.rowIndex, freeReason);
          continue;
        }
      }
      if (nextN > 1025) {
        reject(p.rowIndex, "category-full");
        continue;
      }
      seenContent.add(hex);
      seenSkeleton.add(skelHex);
      if (freeState && nextN <= 25) {
        acceptFreeSlot(freeState, { title: p.title, text: p.body, subTopic: p.subTopic }, categoryMask);
      }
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
      const insertStart = Date.now();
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
      insertMs = Date.now() - insertStart;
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
    // Keep the public predicate fresh (Issue #15 comment 7473696039): the
    // public site reads the CACHED prompt_count / free_count, so a
    // category stayed invisible until a manual stats refresh. Recompute
    // this one category's counts from the prompts table inside the same
    // transaction — the index on prompts(category, ...) makes this a
    // small scan, and the recompute (not an increment) is idempotent on
    // retry.
    await tx`
      update prompt_categories c set
        prompt_count = coalesce(s.n, 0),
        free_count = coalesce(s.f, 0)
      from (
        select count(*)::int as n, count(*) filter (where is_free)::int as f
        from prompts where not retired and category = ${category}
      ) s
      where c.slug = ${category} and c.parent_slug is not null
    `;
    // Record the batch ONLY here, inside the same transaction. If this
    // transaction commits, the batch is done and a retry returns this row.
    // If it rolls back, no batch row exists and a retry re-processes.
    await tx`
      insert into ingest_batches (batch_id, agent_id, category, received, accepted, rejected)
      values (${batchId}::uuid, ${agentId}, ${category}, ${rows.length}, ${acceptedRows.length}, ${JSON.stringify(rejected)}::jsonb)
    `;
    console.log("ingest batch phases", {
      batch_id: batchId,
      category,
      candidate_ms: candidateMs,
      body_ms: bodyMs,
      insert_ms: insertMs,
      candidates: candidateCount,
      hot_pairs_sampled: hotPairKeys.size,
      accepted: acceptedRows.length,
    });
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
