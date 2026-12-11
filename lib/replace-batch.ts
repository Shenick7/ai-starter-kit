// Stage a "mode": "replace" batch in prompt_replacements, then swap it onto
// a public category in one transaction. Called only when SWAP_ENABLED is on.
// Normal processBatch never imports this module.
//
// Staging does not update prompts, category_quota, or prompt_categories.
// The swap retires the old rows and inserts the staged rows together. If
// the quality check fails, or the live count would change, the swap is not
// started (or the transaction rolls back) and the live category stays as it
// was. A half-applied swap is not a state we commit.
//
// The swap is safe to call again for the same replace_run_id. A timed-out
// attempt rolls back, so the next call starts clean. If a previous attempt
// did commit part of the write (some rows retired with this run's reason,
// or some staged public_ids already live), the next call finishes the
// missing rows and does not insert or retire them twice.

import "server-only";

import type postgres from "postgres";
import {
  HOT_PAIR_ROW_LIMIT,
  MAX_CANDIDATES,
  STEP_A_MIN_CHUNK,
  STEP_A_PAIRS_PER_CHUNK,
  STEP_A_PER_PAIR_CAP,
  requireKnownCategory,
  type BatchResult,
  type Sql,
} from "./ingest-core";
import {
  checkQuality,
  contentHash,
  isNearDuplicate,
  jaccardEstimate,
  lshBands,
  minhashSignature,
  NEAR_DUPLICATE_RESCORE_ESTIMATE,
  normalizeBody,
  shingles,
  skeletonHash,
  skeletonText,
  type NearDuplicateCandidate,
} from "./ingest";
import {
  QUALITY_PAID_WINDOW,
  REPLACE_FREE,
  REPLACE_TARGET,
  assertLiveCountHeld,
  evaluateReplacementQuality,
  replacementPublicId,
  type QualityRow,
} from "./replace-quality";

type Tx = postgres.TransactionSql;

export type SwapState = "partial" | "swapped" | "failed" | "pending";

export type ReplaceBatchResult = BatchResult & {
  replace_run_id: string;
  staged_accepted: number;
  staged_free: number;
  swap: SwapState;
  fail_reasons: string[];
};

type Prepared = {
  rowIndex: number;
  title: string;
  body: string;
  useCase: string;
  subTopic: string | null;
  isFree: boolean;
  content: Buffer;
  skeleton: Buffer;
  sig: bigint[];
  skeletonShingles: string[];
};

type StagedSig = { sig: bigint[]; skeletonShingles: string[] };

function pgCode(err: unknown): string {
  if (!err || typeof err !== "object" || !("code" in err)) return "";
  return String((err as { code: unknown }).code || "");
}

function isStatementTimeout(err: unknown): boolean {
  if (!err || typeof err !== "object" || !("message" in err)) return false;
  const message = (err as { message: unknown }).message;
  return typeof message === "string" && message.includes("canceling statement due to statement timeout");
}

function asBigints(value: unknown): bigint[] {
  if (!Array.isArray(value)) return [];
  return value.map((part) => (typeof part === "bigint" ? part : BigInt(String(part))));
}

export function parseReplaceRows(raw: unknown[], category: string): { prepared: Prepared[]; badLines: number; rejected: Record<string, number>; samples: { row: number; reason: string }[] } {
  const prepared: Prepared[] = [];
  const rejected: Record<string, number> = {};
  const samples: { row: number; reason: string }[] = [];
  let badLines = 0;
  const reject = (rowIndex: number, reason: string) => {
    rejected[reason] = (rejected[reason] || 0) + 1;
    if (samples.length < 20) samples.push({ row: rowIndex, reason });
  };
  raw.forEach((item, rowIndex) => {
    const obj = (item || {}) as Record<string, unknown>;
    const title = typeof obj.title === "string" ? obj.title.trim() : "";
    const body = typeof obj.body === "string" ? obj.body.trim() : "";
    if (!title || !body) {
      badLines++;
      reject(rowIndex, "bad-row");
      return;
    }
    const row = {
      category,
      title,
      text: body,
      useCase: typeof obj.use_case === "string" ? obj.use_case : null,
      subTopic: typeof obj.sub_topic === "string" ? obj.sub_topic : null,
    };
    const quality = checkQuality(row);
    if (!quality.ok) {
      reject(rowIndex, quality.reasons[0] ?? "quality-failed");
      return;
    }
    const normalised = normalizeBody(body);
    const skeleton = skeletonText(normalised);
    prepared.push({
      rowIndex,
      title,
      body,
      useCase: row.useCase || "",
      subTopic: row.subTopic,
      isFree: obj.is_free === true,
      content: contentHash(normalised),
      skeleton: skeletonHash(skeleton),
      sig: minhashSignature(shingles(skeleton)),
      skeletonShingles: shingles(skeleton),
    });
  });
  return { prepared, badLines, rejected, samples };
}

type BandPair = { band: number; bucket: bigint };

function pairArrays(pairs: BandPair[]): { bands: number[]; buckets: string[] } {
  return { bands: pairs.map((pair) => pair.band), buckets: pairs.map((pair) => pair.bucket.toString()) };
}

function pairKey(band: unknown, bucket: unknown): string {
  return `${Number(band)}:${String(bucket)}`;
}

// Same hot-bucket skip and chunking as processBatch, plus one extra filter:
// prompts that already belong to this category are not candidates. Those
// rows are the ones the swap will retire, so the new set is allowed to sit
// near them. Every other live prompt is still a near-duplicate candidate.
async function libraryNearIndexes(tx: Tx, category: string, prepared: Prepared[]): Promise<Set<number>> {
  const bad = new Set<number>();
  if (!prepared.length) return bad;
  const bandPairs: BandPair[] = [];
  for (const row of prepared) for (const band of lshBands(row.sig)) bandPairs.push(band);
  if (!bandPairs.length) return bad;

  const merged: { prompt_id: string; minhash: bigint[]; band: number; bucket: bigint }[] = [];
  const loadChunk = async (pairs: BandPair[]): Promise<void> => {
    const run = async (sp: Tx): Promise<void> => {
      const { bands, buckets } = pairArrays(pairs);
      const hotRows = await sp<{ band: number; bucket: string }[]>`
        select q.band::int as band, q.bucket::text as bucket
        from (
          select distinct band, bucket
          from unnest(${bands}::smallint[], ${buckets}::bigint[]) as u(band, bucket)
        ) as q(band, bucket)
        cross join lateral (
          select count(*)::int as n
          from (
            select 1 from prompt_lsh l
            where l.band = q.band and l.bucket = q.bucket
            limit ${HOT_PAIR_ROW_LIMIT + 1}
          ) hit
        ) c
        where c.n > ${HOT_PAIR_ROW_LIMIT}
      `;
      const hot = new Set(hotRows.map((row) => pairKey(row.band, row.bucket)));
      const kept = pairs.filter((pair) => !hot.has(pairKey(pair.band, pair.bucket)));
      if (!kept.length) return;
      const keptArrays = pairArrays(kept);
      const rows = await sp<{ prompt_id: string; minhash: unknown; band: number; bucket: string }[]>`
        select p.id::text as prompt_id, p.minhash, s.band, s.bucket::text as bucket
        from (
          select distinct band, bucket
          from unnest(${keptArrays.bands}::smallint[], ${keptArrays.buckets}::bigint[]) as u(band, bucket)
        ) as q(band, bucket)
        cross join lateral (
          select l.prompt_id, l.band, l.bucket
          from prompt_lsh l
          where l.band = q.band and l.bucket = q.bucket
          order by l.prompt_id desc
          limit ${STEP_A_PER_PAIR_CAP}
        ) s
        join prompts p on p.id = s.prompt_id
        where not p.retired and p.category <> ${category}
      `;
      for (const row of rows) {
        merged.push({
          prompt_id: row.prompt_id,
          minhash: asBigints(row.minhash),
          band: Number(row.band),
          bucket: BigInt(row.bucket),
        });
      }
    };
    try {
      await tx.savepoint((sp) => run(sp as Tx));
    } catch (err) {
      if (!isStatementTimeout(err) || pairs.length <= STEP_A_MIN_CHUNK) throw err;
      const mid = Math.floor(pairs.length / 2);
      await loadChunk(pairs.slice(0, mid));
      await loadChunk(pairs.slice(mid));
    }
  };

  for (let start = 0; start < bandPairs.length; start += STEP_A_PAIRS_PER_CHUNK) {
    await loadChunk(bandPairs.slice(start, start + STEP_A_PAIRS_PER_CHUNK));
  }
  merged.sort((a, b) => (BigInt(a.prompt_id) > BigInt(b.prompt_id) ? -1 : 1));
  const candRows = merged.slice(0, MAX_CANDIDATES);
  const candSig = new Map<string, bigint[]>();
  const candIdsByBand = new Map<string, Set<string>>();
  for (const row of candRows) {
    if (!candSig.has(row.prompt_id)) candSig.set(row.prompt_id, row.minhash);
    const key = pairKey(row.band, row.bucket);
    let ids = candIdsByBand.get(key);
    if (!ids) {
      ids = new Set();
      candIdsByBand.set(key, ids);
    }
    ids.add(row.prompt_id);
  }
  const passingIds = new Set<string>();
  const perRow = new Map<number, Set<string>>();
  prepared.forEach((row, index) => {
    const ids = new Set<string>();
    for (const band of lshBands(row.sig)) {
      for (const id of candIdsByBand.get(pairKey(band.band, band.bucket)) || []) ids.add(id);
    }
    const passing = new Set<string>();
    for (const id of ids) {
      const sig = candSig.get(id);
      if (sig && jaccardEstimate(row.sig, sig) >= NEAR_DUPLICATE_RESCORE_ESTIMATE) {
        passing.add(id);
        passingIds.add(id);
      }
    }
    if (passing.size) perRow.set(index, passing);
  });
  const bodies = new Map<string, string>();
  if (passingIds.size) {
    const bodyRows = await tx<{ prompt_id: string; body: string }[]>`
      select id::text as prompt_id, body from prompts where id = any(${[...passingIds]}::bigint[])
    `;
    for (const row of bodyRows) bodies.set(row.prompt_id, row.body);
  }
  const shingleCache = new Map<string, string[]>();
  const shinglesOf = (id: string) => {
    let cached = shingleCache.get(id);
    if (!cached) {
      cached = shingles(skeletonText(normalizeBody(bodies.get(id) ?? "")));
      shingleCache.set(id, cached);
    }
    return cached;
  };
  for (const [index, passing] of perRow) {
    const row = prepared[index];
    const candidates: NearDuplicateCandidate[] = [...passing].map((id) => ({
      sig: candSig.get(id) || [],
      shingles: () => shinglesOf(id),
    }));
    if (isNearDuplicate(row.sig, row.skeletonShingles, candidates)) bad.add(index);
  }
  return bad;
}

function stagedAndBatchNearIndexes(prepared: Prepared[], staged: StagedSig[]): Set<number> {
  const bad = new Set<number>();
  const bandTo: { sig: bigint[]; shingles: string[] }[][] = [];
  const index = new Map<string, number>();
  const push = (sig: bigint[], skeletonShingles: string[]) => {
    const item = { sig, shingles: skeletonShingles };
    for (const band of lshBands(sig)) {
      const key = pairKey(band.band, band.bucket);
      let at = index.get(key);
      if (at === undefined) {
        at = bandTo.length;
        index.set(key, at);
        bandTo.push([]);
      }
      bandTo[at].push(item);
    }
  };
  for (const row of staged) push(row.sig, row.skeletonShingles);
  prepared.forEach((row, i) => {
    const earlier: NearDuplicateCandidate[] = [];
    const seen = new Set<bigint[]>();
    for (const band of lshBands(row.sig)) {
      const at = index.get(pairKey(band.band, band.bucket));
      if (at === undefined) continue;
      for (const item of bandTo[at]) {
        if (seen.has(item.sig)) continue;
        seen.add(item.sig);
        earlier.push({ sig: item.sig, shingles: () => item.shingles });
      }
    }
    if (earlier.length && isNearDuplicate(row.sig, row.skeletonShingles, earlier)) bad.add(i);
    push(row.sig, row.skeletonShingles);
  });
  return bad;
}

type RunRow = {
  replace_run_id: string;
  category: string;
  status: string;
  accepted: number;
  free_count: number;
  fail_reasons: string[] | null;
};

function emptyResult(batchId: string, received: number, runId: string): ReplaceBatchResult {
  return {
    batch_id: batchId,
    received,
    accepted: 0,
    rejected: {},
    rejectedSamples: [],
    replace_run_id: runId,
    staged_accepted: 0,
    staged_free: 0,
    swap: "pending",
    fail_reasons: [],
  };
}

async function readRun(sql: Sql, runId: string): Promise<RunRow | null> {
  const [row] = await sql<RunRow[]>`
    select replace_run_id::text as replace_run_id, category, status, accepted, free_count, fail_reasons
    from prompt_replacement_runs where replace_run_id = ${runId}::uuid
  `;
  return row || null;
}

function reasonsOf(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item) => typeof item === "string") : [];
}

// One indexed LSH statement per chunk. prompt_lsh is tens of millions of
// rows; a single unindexed delete of a category's bands does not fit in
// any statement timeout.
const SWAP_LSH_CHUNK = 1_500;

type IdMinhash = { id: string; minhash: unknown };

function replaceReason(runId: string): string {
  return "replaced-by:" + runId;
}

function chunkAt<T>(items: T[], size: number, start: number): T[] {
  return items.slice(start, start + size);
}

async function lshPromptIdIndexReady(tx: Tx): Promise<boolean> {
  const [row] = await tx<{ ok: number }[]>`
    select 1 as ok
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    join pg_index i on i.indexrelid = c.oid
    where c.relname = 'prompt_lsh_prompt_id_idx'
      and n.nspname = 'public'
      and c.relkind = 'i'
      and i.indisvalid
  `;
  return Boolean(row);
}

// Drop LSH bands for these prompts. When prompt_lsh_prompt_id_idx is valid,
// one index delete covers every id (including a row whose minhash is null).
// Until that migration is applied, delete through prompt_lsh_lookup
// (band, bucket), which already exists, in chunks. A prompt_id-only delete
// on this table sequential-scans and is what statement_timeout was cancelling.
async function deleteLshFor(tx: Tx, rows: IdMinhash[], byPromptId: boolean): Promise<void> {
  if (!rows.length) return;
  if (byPromptId) {
    const ids = rows.map((row) => row.id);
    await tx`
      delete from prompt_lsh where prompt_id = any(${ids}::bigint[])
    `;
    return;
  }
  const bands: number[] = [];
  const buckets: string[] = [];
  const pids: string[] = [];
  for (const row of rows) {
    const sig = asBigints(row.minhash);
    if (!sig.length) continue;
    for (const band of lshBands(sig)) {
      bands.push(band.band);
      buckets.push(band.bucket.toString());
      pids.push(row.id);
    }
  }
  for (let start = 0; start < bands.length; start += SWAP_LSH_CHUNK) {
    const bandSlice = chunkAt(bands, SWAP_LSH_CHUNK, start);
    const bucketSlice = chunkAt(buckets, SWAP_LSH_CHUNK, start);
    const pidSlice = chunkAt(pids, SWAP_LSH_CHUNK, start);
    await tx`
      delete from prompt_lsh l
      using (
        select u.band, u.bucket, u.prompt_id
        from unnest(${bandSlice}::smallint[], ${bucketSlice}::bigint[], ${pidSlice}::bigint[])
          as u(band, bucket, prompt_id)
      ) x
      where l.band = x.band and l.bucket = x.bucket and l.prompt_id = x.prompt_id
    `;
  }
}

async function insertLshFor(tx: Tx, rows: { id: string; sig: bigint[] }[]): Promise<void> {
  const bands: number[] = [];
  const buckets: string[] = [];
  const pids: string[] = [];
  for (const row of rows) {
    if (!row.sig.length) continue;
    for (const band of lshBands(row.sig)) {
      bands.push(band.band);
      buckets.push(band.bucket.toString());
      pids.push(row.id);
    }
  }
  for (let start = 0; start < bands.length; start += SWAP_LSH_CHUNK) {
    const bandSlice = chunkAt(bands, SWAP_LSH_CHUNK, start);
    const bucketSlice = chunkAt(buckets, SWAP_LSH_CHUNK, start);
    const pidSlice = chunkAt(pids, SWAP_LSH_CHUNK, start);
    await tx`
      insert into prompt_lsh (band, bucket, prompt_id)
      select u.band, u.bucket, u.prompt_id
      from unnest(${bandSlice}::smallint[], ${bucketSlice}::bigint[], ${pidSlice}::bigint[])
        as u(band, bucket, prompt_id)
    `;
  }
}

// Swap, or record a category-level failure. Live prompts are modified only
// inside the success path, after every check has passed, in this transaction.
export async function finishReplacementRun(sql: Sql, runId: string): Promise<{ swap: SwapState; fail_reasons: string[]; accepted: number; free: number }> {
  const run = await readRun(sql, runId);
  if (!run) return { swap: "pending", fail_reasons: [], accepted: 0, free: 0 };
  if (run.status === "swapped") return { swap: "swapped", fail_reasons: [], accepted: run.accepted, free: run.free_count };
  if (run.status === "failed") return { swap: "failed", fail_reasons: reasonsOf(run.fail_reasons), accepted: run.accepted, free: run.free_count };
  if (run.accepted !== REPLACE_TARGET || run.free_count !== REPLACE_FREE) {
    return { swap: "partial", fail_reasons: [], accepted: run.accepted, free: run.free_count };
  }

  const outcome = await sql.begin(async (tx) => {
    // 120s, under the route maxDuration of 300s. 20s cancelled the swap
    // after the quality gate had passed. A timeout here rolls the
    // transaction back; the same replace_run_id can be called again.
    await tx`set local statement_timeout = '120s'`;
    await tx`select pg_advisory_xact_lock(hashtext('replace'), hashtext(${run.category}))`;
    const [locked] = await tx<RunRow[]>`
      select replace_run_id::text as replace_run_id, category, status, accepted, free_count, fail_reasons
      from prompt_replacement_runs where replace_run_id = ${runId}::uuid for update
    `;
    if (!locked || locked.status !== "staging") {
      const state: SwapState = locked?.status === "swapped" ? "swapped" : locked?.status === "failed" ? "failed" : "pending";
      return { swap: state, fail_reasons: reasonsOf(locked?.fail_reasons), accepted: locked?.accepted || 0, free: locked?.free_count || 0 };
    }
    if (locked.accepted !== REPLACE_TARGET || locked.free_count !== REPLACE_FREE) {
      return { swap: "partial" as const, fail_reasons: [], accepted: locked.accepted, free: locked.free_count };
    }
    const staged = await tx<{ id: string; title: string; body: string; use_case: string | null; is_free: boolean; content_hex: string; skeleton_hex: string; minhash: unknown; source_agent: string | null }[]>`
      select id::text as id, title, body, use_case, is_free,
             encode(content_hash, 'hex') as content_hex,
             encode(skeleton_hash, 'hex') as skeleton_hex,
             minhash, source_agent
      from prompt_replacements
      where replace_run_id = ${runId}::uuid
      order by is_free desc, id asc
    `;
    const free = staged.filter((row) => row.is_free);
    const paid = staged.filter((row) => !row.is_free);
    if (free.length !== REPLACE_FREE || staged.length !== REPLACE_TARGET) {
      return { swap: "partial" as const, fail_reasons: [], accepted: staged.length, free: free.length };
    }
    const [cat] = await tx<{ name: string }[]>`
      select name from prompt_categories where slug = ${locked.category} and parent_slug is not null
    `;
    const window: QualityRow[] = [
      ...free.slice(0, REPLACE_FREE),
      ...paid.slice(0, QUALITY_PAID_WINDOW),
    ].map((row) => ({ title: row.title, text: row.body, free: row.is_free }));
    const verdict = evaluateReplacementQuality(locked.category, cat?.name || "", window);
    const ordered = [...free, ...paid];
    const sortKeys = ordered.map((_, index) => index + 1);
    const publicIds = sortKeys.map((sortKey) => replacementPublicId(locked.category, runId, sortKey));
    const reason = replaceReason(runId);
    // What this run already wrote. A rolled-back timeout leaves these empty.
    // A committed partial write is finished in place, not failed and not duplicated.
    const alreadyInserted = await tx<{ id: string; public_id: string; minhash: unknown }[]>`
      select id::text as id, public_id, minhash
      from prompts
      where public_id = any(${publicIds}::text[])
    `;
    const stillLive = await tx<IdMinhash[]>`
      select id::text as id, minhash
      from prompts
      where category = ${locked.category}
        and not retired
        and not (public_id = any(${publicIds}::text[]))
    `;
    const alreadyRetired = await tx<IdMinhash[]>`
      select id::text as id, minhash
      from prompts
      where category = ${locked.category}
        and retired
        and retired_reason = ${reason}
    `;
    const partialApplied = alreadyInserted.length > 0 || alreadyRetired.length > 0;
    if (!verdict.ok) {
      if (partialApplied) {
        throw Object.assign(new Error("swap-partial-quality"), { code: "swap-partial-quality" });
      }
      await tx`
        update prompt_replacement_runs
        set status = 'failed', fail_reasons = ${JSON.stringify(verdict.reasons)}::jsonb,
            quality = ${JSON.stringify({ pairs: verdict.pairs, max_sentence_share: verdict.maxSentenceShare, disclaimer_share: verdict.disclaimerShare, off_topic: verdict.offTopic, window: verdict.window })}::jsonb,
            updated_at = now()
        where replace_run_id = ${runId}::uuid and status = 'staging'
      `;
      return { swap: "failed" as const, fail_reasons: verdict.reasons, accepted: REPLACE_TARGET, free: REPLACE_FREE };
    }
    // Index lookups, same shape as ingest. A join against prompts plans as
    // a sequential scan of the multi-million-row table and is what
    // statement_timeout was cancelling after the quality gate passed.
    const contentHexes = ordered.map((row) => row.content_hex);
    const skeletonHexes = ordered.map((row) => row.skeleton_hex);
    const [contentHit] = await tx<{ hit: number }[]>`
      select 1 as hit
      from prompts
      where content_hash = any(array(select decode(x, 'hex') from unnest(${contentHexes}::text[]) x))
        and not (category = ${locked.category} and not retired)
      limit 1
    `;
    const [skeletonHit] = await tx<{ hit: number }[]>`
      select 1 as hit
      from prompts
      where not retired
        and category <> ${locked.category}
        and skeleton_hash = any(array(select decode(x, 'hex') from unnest(${skeletonHexes}::text[]) x))
      limit 1
    `;
    if (contentHit || skeletonHit) {
      const reasons = [
        ...(contentHit ? ["content-hash-collision"] : []),
        ...(skeletonHit ? ["skeleton-hash-collision"] : []),
      ];
      if (partialApplied) {
        throw Object.assign(new Error(`swap-partial-collision: ${reasons.join(",")}`), { code: "swap-partial-collision" });
      }
      await tx`
        update prompt_replacement_runs
        set status = 'failed', fail_reasons = ${JSON.stringify(reasons)}::jsonb, updated_at = now()
        where replace_run_id = ${runId}::uuid and status = 'staging'
      `;
      return { swap: "failed" as const, fail_reasons: reasons, accepted: REPLACE_TARGET, free: REPLACE_FREE };
    }

    await tx`select pg_advisory_xact_lock(hashtext(${locked.category}))`;
    // Old live rows plus rows this run already retired. New public_ids are
    // excluded, so a partial insert is not counted as something to retire.
    if (stillLive.length + alreadyRetired.length !== REPLACE_TARGET) {
      const reasons = [`live-count-not-1025: ${stillLive.length + alreadyRetired.length}`];
      if (partialApplied) {
        throw Object.assign(new Error(reasons[0]), { code: "swap-would-drop-count" });
      }
      await tx`
        update prompt_replacement_runs
        set status = 'failed', fail_reasons = ${JSON.stringify(reasons)}::jsonb, updated_at = now()
        where replace_run_id = ${runId}::uuid and status = 'staging'
      `;
      return { swap: "failed" as const, fail_reasons: reasons, accepted: REPLACE_TARGET, free: REPLACE_FREE };
    }

    const insertedByPublic = new Map(alreadyInserted.map((row) => [row.public_id, row]));
    const missingIdx = sortKeys.map((_, index) => index).filter((index) => !insertedByPublic.has(publicIds[index]));
    if (partialApplied) {
      console.log("replacement swap resuming", {
        replace_run_id: runId,
        category: locked.category,
        already_inserted: alreadyInserted.length,
        already_retired: alreadyRetired.length,
        still_live: stillLive.length,
      });
    }
    let retiredNow: { id: string }[] = [];
    if (stillLive.length) {
      const liveIds = stillLive.map((row) => row.id);
      retiredNow = await tx<{ id: string }[]>`
        update prompts
        set retired = true,
            retired_reason = ${reason},
            retired_at = now(),
            content_hash = decode(md5('replaced:' || id::text), 'hex') || decode(md5('slot:' || id::text), 'hex')
        where id = any(${liveIds}::bigint[])
          and category = ${locked.category}
          and not retired
        returning id::text as id
      `;
      if (retiredNow.length !== stillLive.length) {
        throw Object.assign(new Error(`swap-retire-mismatch: retired ${retiredNow.length} of ${stillLive.length}`), { code: "swap-would-drop-count" });
      }
    }
    // postgres.js types a JS boolean[] as boolean (oid 16), so
    // unnest($1::boolean[]) fails with "cannot cast type boolean to boolean[]".
    // ordered is the free rows, then the paid rows, and sortKeys is 1..n in
    // that order, so the flag is the position. A number[] stays untyped and
    // the ::int[] cast is what Postgres infers, same as the ingest insert.
    const missing = missingIdx.map((index) => ordered[index]);
    const missingPublicIds = missingIdx.map((index) => publicIds[index]);
    const missingSortKeys = missingIdx.map((index) => sortKeys[index]);
    let inserted: { id: string; public_id: string }[] = [];
    if (missing.length) {
      inserted = await tx<{ id: string; public_id: string }[]>`
        insert into prompts
          (public_id, category, title, body, use_case, is_free, sort_key, content_hash, skeleton_hash, minhash, source_agent, batch_id)
        select unnest(${missingPublicIds}::text[]),
               ${locked.category},
               unnest(${missing.map((row) => row.title)}::text[]),
               unnest(${missing.map((row) => row.body)}::text[]),
               unnest(${missing.map((row) => row.use_case || "")}::text[]),
               (unnest(${missingSortKeys}::int[]) <= ${free.length}),
               unnest(${missingSortKeys}::int[]),
               decode(unnest(${missing.map((row) => row.content_hex)}::text[]), 'hex'),
               decode(unnest(${missing.map((row) => row.skeleton_hex)}::text[]), 'hex'),
               (unnest(${missing.map((row) => `{${asBigints(row.minhash).map((part) => part.toString()).join(",")}}`)}::text[]))::bigint[],
               unnest(${missing.map((row) => row.source_agent || "")}::text[]),
               ${runId}::uuid
        on conflict (public_id) do nothing
        returning id::text as id, public_id
      `;
      if (inserted.length !== missing.length) {
        throw Object.assign(new Error(`swap-insert-mismatch: inserted ${inserted.length}`), { code: "swap-would-drop-count" });
      }
    }
    const byPromptId = await lshPromptIdIndexReady(tx);
    await deleteLshFor(tx, [...stillLive, ...alreadyRetired], byPromptId);
    const sigByPublic = new Map(publicIds.map((publicId, index) => [publicId, asBigints(ordered[index].minhash)]));
    const newLsh = [
      ...alreadyInserted.map((row) => ({ id: row.id, sig: asBigints(row.minhash) })),
      ...inserted.map((row) => ({ id: row.id, sig: sigByPublic.get(row.public_id) ?? [] })),
    ];
    await deleteLshFor(tx, newLsh.map((row) => ({ id: row.id, minhash: row.sig })), byPromptId);
    await insertLshFor(tx, newLsh);
    const [liveAfter] = await tx<{ n: number; f: number }[]>`
      select count(*)::int as n, count(*) filter (where is_free)::int as f
      from prompts where category = ${locked.category} and not retired
    `;
    assertLiveCountHeld(REPLACE_TARGET, liveAfter?.n ?? 0);
    if ((liveAfter?.f ?? 0) < REPLACE_FREE) {
      throw Object.assign(new Error("swap-would-drop-free"), { code: "swap-would-drop-count" });
    }
    await tx`
      update prompt_categories c set
        prompt_count = greatest(c.prompt_count, coalesce(s.n, 0)),
        free_count = greatest(c.free_count, coalesce(s.f, 0))
      from (
        select count(*)::int as n, count(*) filter (where is_free)::int as f
        from prompts where not retired and category = ${locked.category}
      ) s
      where c.slug = ${locked.category} and c.parent_slug is not null
    `;
    await tx`
      insert into category_quota (category, target_free, target_paid, next_n)
      values (${locked.category}, 25, 1000, 1026)
      on conflict (category) do update
      set next_n = greatest(category_quota.next_n, 1026)
    `;
    await tx`
      update prompt_replacement_runs
      set status = 'swapped', fail_reasons = '[]'::jsonb, swapped_at = now(), updated_at = now()
      where replace_run_id = ${runId}::uuid
    `;
    return { swap: "swapped" as const, fail_reasons: [], accepted: REPLACE_TARGET, free: REPLACE_FREE };
  });
  if (outcome.swap === "swapped") {
    console.log("replacement swapped", { replace_run_id: runId, category: run.category, accepted: REPLACE_TARGET });
  } else if (outcome.swap === "failed") {
    console.log("replacement not swapped", { replace_run_id: runId, category: run.category, reasons: outcome.fail_reasons });
  }
  return outcome;
}

export async function processReplaceBatch(
  sql: Sql,
  batchId: string,
  agentId: string,
  category: string,
  rawRows: unknown[],
  replaceRunId: string,
): Promise<ReplaceBatchResult> {
  try {
    const [existing] = await sql<{ accepted: number; rejected: Record<string, number>; replace_run_id: string }[]>`
      select accepted, rejected, replace_run_id::text as replace_run_id
      from prompt_replacement_batches where batch_id = ${batchId}::uuid
    `;
    if (existing) {
      const finish = await finishReplacementRun(sql, existing.replace_run_id);
      return {
        batch_id: batchId,
        received: rawRows.length,
        accepted: existing.accepted,
        rejected: existing.rejected || {},
        rejectedSamples: [],
        replace_run_id: existing.replace_run_id,
        staged_accepted: finish.accepted,
        staged_free: finish.free,
        swap: finish.swap,
        fail_reasons: finish.fail_reasons,
      };
    }
    await requireKnownCategory(sql, category);
    const [pub] = await sql<{ name: string; prompt_count: number; free_count: number }[]>`
      select name, prompt_count, free_count from prompt_categories
      where slug = ${category} and parent_slug is not null
        and prompt_count >= ${REPLACE_TARGET} and free_count >= ${REPLACE_FREE}
    `;
    if (!pub) {
      throw Object.assign(new Error(`category-not-public: ${category} is not a complete public category`), { code: "category-not-public" });
    }

    const parsed = parseReplaceRows(rawRows, category);
    const result = await sql.begin(async (tx) => {
      await tx`set local statement_timeout = '20s'`;
      await tx`select pg_advisory_xact_lock(hashtext('replace'), hashtext(${category}))`;
      const [other] = await tx<{ replace_run_id: string }[]>`
        select replace_run_id::text as replace_run_id from prompt_replacement_runs
        where category = ${category} and status = 'staging' and replace_run_id <> ${replaceRunId}::uuid
        limit 1
      `;
      if (other) {
        throw Object.assign(new Error(`replace-run-conflict: ${category} already has staging run ${other.replace_run_id}`), { code: "replace-run-conflict" });
      }
      const [prior] = await tx<{ status: string; category: string }[]>`
        select status, category from prompt_replacement_runs where replace_run_id = ${replaceRunId}::uuid
      `;
      if (prior && (prior.status !== "staging" || prior.category !== category)) {
        throw Object.assign(new Error(`replace-run-closed: ${replaceRunId} is ${prior.status}`), { code: "replace-run-closed" });
      }
      if (!prior) {
        await tx`
          insert into prompt_replacement_runs (replace_run_id, category)
          values (${replaceRunId}::uuid, ${category})
        `;
      }
      const stagedRows = await tx<{ content_hex: string; skeleton_hex: string; minhash: unknown; body: string }[]>`
        select encode(content_hash, 'hex') as content_hex, encode(skeleton_hash, 'hex') as skeleton_hex, minhash, body
        from prompt_replacements where replace_run_id = ${replaceRunId}::uuid
      `;
      const [counts] = await tx<{ n: number; f: number }[]>`
        select count(*)::int as n, count(*) filter (where is_free)::int as f
        from prompt_replacements where replace_run_id = ${replaceRunId}::uuid
      `;
      let accepted = counts?.n ?? 0;
      let freeCount = counts?.f ?? 0;
      const seenContent = new Set(stagedRows.map((row) => row.content_hex));
      const seenSkeleton = new Set(stagedRows.map((row) => row.skeleton_hex));
      const stagedSigs: StagedSig[] = stagedRows.map((row) => ({
        sig: asBigints(row.minhash),
        skeletonShingles: shingles(skeletonText(normalizeBody(row.body))),
      }));
      const libraryBad = await libraryNearIndexes(tx, category, parsed.prepared);
      const stagedBad = stagedAndBatchNearIndexes(parsed.prepared, stagedSigs);
      const rejected = { ...parsed.rejected };
      const samples = [...parsed.samples];
      const reject = (rowIndex: number, reason: string) => {
        rejected[reason] = (rejected[reason] || 0) + 1;
        if (samples.length < 20) samples.push({ row: rowIndex, reason });
      };
      const accept: Prepared[] = [];
      for (let i = 0; i < parsed.prepared.length; i++) {
        const row = parsed.prepared[i];
        const contentHex = row.content.toString("hex");
        const skeletonHex = row.skeleton.toString("hex");
        if (seenContent.has(contentHex)) {
          reject(row.rowIndex, "duplicate-content");
          continue;
        }
        if (seenSkeleton.has(skeletonHex)) {
          reject(row.rowIndex, "duplicate-skeleton");
          continue;
        }
        if (libraryBad.has(i) || stagedBad.has(i)) {
          reject(row.rowIndex, "near-duplicate");
          continue;
        }
        if (accepted >= REPLACE_TARGET) {
          reject(row.rowIndex, "replace-full");
          continue;
        }
        let isFree = row.isFree;
        if (isFree && freeCount >= REPLACE_FREE) isFree = false;
        if (!isFree && accepted - freeCount >= REPLACE_TARGET - REPLACE_FREE) {
          reject(row.rowIndex, freeCount >= REPLACE_FREE ? "replace-full" : "paid-full");
          continue;
        }
        seenContent.add(contentHex);
        seenSkeleton.add(skeletonHex);
        accept.push({ ...row, isFree });
        accepted++;
        if (isFree) freeCount++;
      }
      if (accept.length) {
        // Same boolean[] failure as the swap insert. The flag here is per
        // row, not positional: a row marked free is stored paid once the
        // free slots are full. Pass 1/0 and compare each element.
        await tx`
          insert into prompt_replacements
            (replace_run_id, category, batch_id, title, body, use_case, sub_topic, is_free, content_hash, skeleton_hash, minhash, source_agent)
          select ${replaceRunId}::uuid,
                 ${category},
                 ${batchId}::uuid,
                 unnest(${accept.map((row) => row.title)}::text[]),
                 unnest(${accept.map((row) => row.body)}::text[]),
                 unnest(${accept.map((row) => row.useCase)}::text[]),
                 unnest(${accept.map((row) => row.subTopic)}::text[]),
                 (unnest(${accept.map((row) => (row.isFree ? 1 : 0))}::int[]) = 1),
                 decode(unnest(${accept.map((row) => row.content.toString("hex"))}::text[]), 'hex'),
                 decode(unnest(${accept.map((row) => row.skeleton.toString("hex"))}::text[]), 'hex'),
                 (unnest(${accept.map((row) => `{${row.sig.map((part) => part.toString()).join(",")}}`)}::text[]))::bigint[],
                 ${agentId}
        `;
      }
      await tx`
        update prompt_replacement_runs r set
          accepted = s.n,
          free_count = s.f,
          updated_at = now()
        from (
          select count(*)::int as n, count(*) filter (where is_free)::int as f
          from prompt_replacements where replace_run_id = ${replaceRunId}::uuid
        ) s
        where r.replace_run_id = ${replaceRunId}::uuid
      `;
      await tx`
        insert into prompt_replacement_batches (batch_id, replace_run_id, category, received, accepted, rejected)
        values (${batchId}::uuid, ${replaceRunId}::uuid, ${category}, ${rawRows.length}, ${accept.length}, ${JSON.stringify(rejected)}::jsonb)
      `;
      const built = emptyResult(batchId, rawRows.length, replaceRunId);
      built.accepted = accept.length;
      built.rejected = rejected;
      built.rejectedSamples = samples;
      built.staged_accepted = accepted;
      built.staged_free = freeCount;
      return built;
    });
    const finish = await finishReplacementRun(sql, replaceRunId);
    result.swap = finish.swap;
    result.fail_reasons = finish.fail_reasons;
    result.staged_accepted = finish.accepted;
    result.staged_free = finish.free;
    console.log("replacement batch staged", {
      batch_id: batchId,
      category,
      accepted: result.accepted,
      staged_accepted: result.staged_accepted,
      staged_free: result.staged_free,
      swap: result.swap,
    });
    return result;
  } catch (err) {
    if (pgCode(err) === "42P01") {
      throw Object.assign(
        new Error("replacement tables are not migrated (run scripts/migrate-replacements.sql)"),
        { code: "replace-not-migrated" },
      );
    }
    throw err;
  }
}

export type ReplacementView = {
  replace_run_id: string;
  category: string;
  status: string;
  accepted: number;
  free_count: number;
  target_count: number;
  target_free: number;
  fail_reasons: string[] | null;
  quality: unknown;
  updated_at: string | null;
  swapped_at: string | null;
};

function asIso(value: unknown): string | null {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

export async function replacementStatus(sql: Sql, category: string): Promise<{ staging: ReplacementView | null; last: ReplacementView | null }> {
  const rows = await sql<{
    replace_run_id: string;
    category: string;
    status: string;
    accepted: number;
    free_count: number;
    target_count: number;
    target_free: number;
    fail_reasons: string[] | null;
    quality: unknown;
    updated_at: unknown;
    swapped_at: unknown;
  }[]>`
    select replace_run_id::text as replace_run_id, category, status, accepted, free_count,
           target_count, target_free, fail_reasons, quality, updated_at, swapped_at
    from prompt_replacement_runs
    where category = ${category}
    order by updated_at desc
    limit 5
  `;
  const views: ReplacementView[] = rows.map((row) => ({
    replace_run_id: row.replace_run_id,
    category: row.category,
    status: row.status,
    accepted: row.accepted,
    free_count: row.free_count,
    target_count: row.target_count,
    target_free: row.target_free,
    fail_reasons: reasonsOf(row.fail_reasons),
    quality: row.quality,
    updated_at: asIso(row.updated_at),
    swapped_at: asIso(row.swapped_at),
  }));
  const staging = views.find((view) => view.status === "staging") || null;
  const last = views.find((view) => view.status === "swapped" || view.status === "failed") || null;
  return { staging, last };
}
