// Two-step LSH candidate fetch (Issue #15 comment 7452009405): a
// candidate's body must only be fetched after it passes the MinHash
// estimate pre-filter. There is no test framework installed in this repo,
// so this runs with the Node test runner via tsx (plain `node --test`
// cannot resolve the extensionless relative imports):
//   npx tsx --conditions=react-server --test lib/ingest-core.test.ts
// The react-server condition keeps the `server-only` import in
// lib/ingest-core.ts from throwing outside a Server Component.
import { test } from "node:test";
import assert from "node:assert/strict";
import { processBatch, MAX_CANDIDATES, STEP_A_PAIRS_PER_CHUNK, type Sql } from "./ingest-core";
import { refreshPromptStatsIfStale } from "./prompt-schema";
import {
  jaccardEstimate,
  jaccardExact,
  lshBands,
  minhashSignature,
  normalizeBody,
  shingles,
  skeletonText,
  type IngestRow,
} from "./ingest";

const CATEGORY = "test-category";
const NEW_TITLE = "Weekly meal plan for busy families";
const NEW_BODY =
  "Create a simple weekly meal plan for a family of four with two school children and one vegetarian adult. " +
  "Include breakfast lunch and dinner for seven days with a shopping list and prep steps for each evening meal.";
// A body on a different topic: exact Jaccard vs the new row is ~0, so it
// is not a near-duplicate — it must still be fetched (it passed the
// estimate) and the new row must be accepted.
const BODY_A =
  "Start each morning with ten minutes of gentle stretching for stiff shoulders and a short walk outside before breakfast. " +
  "Keep a simple routine for five weekdays with a rest day on Sunday and track progress in a notebook each evening.";

test("candidate body is only fetched after passing the MinHash estimate", async () => {
  const newSig = minhashSignature(shingles(skeletonText(normalizeBody(NEW_BODY))));
  const newShingles = shingles(skeletonText(normalizeBody(NEW_BODY)));
  const newBands = lshBands(newSig);
  const band0Bucket = newBands[0].bucket;
  // Candidate 1001: identical signature — estimate 1.0, passes.
  // Candidate 1002: shares only band 0 (first two MinHash values) —
  // estimate 0.1, below the 0.2 pre-filter.
  const otherSig = minhashSignature(
    shingles(skeletonText(normalizeBody("Pack a small bag with water snacks and a map before a long train ride across the countryside"))),
  );
  const sigA = newSig;
  const sigB = [newSig[0], newSig[1], ...otherSig.slice(2)];
  assert.equal(jaccardEstimate(newSig, sigA), 1);
  assert.ok(jaccardEstimate(newSig, sigB) < 0.2);
  assert.ok(jaccardExact(newShingles, shingles(skeletonText(normalizeBody(BODY_A)))) < 0.5);

  type QueryCall = { sql: string; params: unknown[] };
  const calls: QueryCall[] = [];
  const requestedBodyIds: string[] = [];

  const route = (sqlText: string, values: unknown[]): Record<string, unknown>[] => {
    if (sqlText.includes("from ingest_batches")) return [];
    if (sqlText.includes("from prompt_categories")) return [{ slug: CATEGORY }];
    if (sqlText.includes("update prompt_categories")) return [];
    if (sqlText.includes("pg_advisory_xact_lock")) return [];
    if (sqlText.includes("set local statement_timeout")) return [];
    if (sqlText.includes("insert into category_quota")) return [];
    if (sqlText.includes("from category_quota")) return [{ next_n: 1 }];
    if (sqlText.includes("content_hash = any")) return [];
    if (sqlText.includes("skeleton_hash = any")) return [];
    if (sqlText.includes("join prompt_lsh")) {
      // Step A: id + signature only — the mock returns no body field,
      // mirroring the fixed query.
      return [
        { prompt_id: "1001", minhash: sigA, band: 0, bucket: band0Bucket },
        { prompt_id: "1002", minhash: sigB, band: 0, bucket: band0Bucket },
      ];
    }
    if (sqlText.includes("where id = any")) {
      const ids = (values[0] as string[]) ?? [];
      requestedBodyIds.push(...ids);
      return ids.filter((id) => id === "1001").map((id) => ({ prompt_id: id, body: BODY_A }));
    }
    if (sqlText.includes("insert into prompts")) {
      return [{ id: "9001", public_id: `${CATEGORY}-00001` }];
    }
    if (sqlText.includes("insert into prompt_lsh")) return [];
    if (sqlText.includes("update category_quota")) return [];
    if (sqlText.includes("insert into ingest_batches")) return [];
    throw new Error(`unexpected query: ${sqlText}`);
  };

  const runQuery = async (strings: TemplateStringsArray, ...values: unknown[]) => {
    const sqlText = strings.join("?");
    calls.push({ sql: sqlText, params: values });
    return route(sqlText, values);
  };
  const fakeDb = Object.assign(runQuery, {
    begin: async <T>(cb: (tx: typeof runQuery) => Promise<T>): Promise<T> => cb(runQuery),
  });
  const sql = fakeDb as unknown as Sql;

  const row: IngestRow = { category: "", title: NEW_TITLE, text: NEW_BODY, useCase: null, subTopic: null };
  const result = await processBatch(sql, "00000000-0000-0000-0000-000000000001", "test-agent", CATEGORY, [row]);

  // Step A never selects a body column, and caps candidates at 5,000.
  const lshQuery = calls.find((c) => c.sql.includes("join prompt_lsh"));
  assert.ok(lshQuery, "expected the LSH candidate query to run");
  assert.ok(!lshQuery.sql.includes("p.body"), "step A must not select p.body");
  assert.ok(lshQuery.sql.includes("limit 5000"), "step A must cap candidates at 5,000");
  // Step B fetches the body only for the candidate that passed the
  // estimate (1001, estimate 1.0), not for 1002 (estimate 0.1).
  assert.deepEqual(requestedBodyIds, ["1001"]);
  // The passing candidate is a different topic, so exact Jaccard < 0.5
  // and the new row is accepted, not rejected as a near-duplicate.
  assert.equal(result.accepted, 1);
  assert.deepEqual(result.rejected, {});
  // The cached per-category counts are refreshed inside the same
  // transaction, so the category becomes visible without a manual
  // stats refresh (Issue #15 comment 7473696039).
  const catUpdate = calls.find((c) => c.sql.includes("update prompt_categories"));
  assert.ok(catUpdate, "expected the per-category cached-count update to run");
  assert.ok(catUpdate.params.includes(CATEGORY), "the update must target the batch category");
  assert.ok(catUpdate.sql.includes("not retired"), "the recompute must exclude retired prompts");
});

test("step A candidate fetch is chunked at 1,500 pairs, merged newest-first and capped at 5,000", async () => {
  // 160 new rows x 10 LSH bands = 1,600 pairs -> 2 chunks (1,500 + 100).
  // The bodies differ only in a trailing "Variation N." token, so rows
  // 1..159 are in-batch near-duplicates of row 0; that does not matter
  // here — step A runs on every prepared row before any rejection.
  const ROWS = 160;
  const sig0 = minhashSignature(shingles(skeletonText(normalizeBody(NEW_BODY))));
  const bands0 = lshBands(sig0);
  const otherSig = minhashSignature(
    shingles(skeletonText(normalizeBody("Pack a small bag with water snacks and a map before a long train ride across the countryside"))),
  );
  // Failing signature: shares only the first two MinHash values with row
  // 0, so the estimate is 0.1 — below the 0.2 pre-filter.
  const failSig = [sig0[0], sig0[1], ...otherSig.slice(2)];

  type QueryCall = { sql: string; params: unknown[] };
  const calls: QueryCall[] = [];
  const requestedBodyIds: string[] = [];
  let stepACalls = 0;

  const stepARows = (callIndex: number): Record<string, unknown>[] => {
    if (callIndex === 0) {
      // Chunk 1: 3,000 candidates, ids 10000..12999, all failing.
      return Array.from({ length: 3000 }, (_, i) => ({
        prompt_id: String(10000 + i),
        minhash: failSig,
        band: 0,
        bucket: 0n,
      }));
    }
    // Chunk 2: 3,000 candidates, ids 13000..15999, all failing, plus the
    // one passing candidate — the newest id, so it only survives the
    // 5,000 cap if the merge sorts newest-first.
    const rows = Array.from({ length: 3000 }, (_, i) => ({
      prompt_id: String(13000 + i),
      minhash: failSig,
      band: 0,
      bucket: 0n,
    }));
    rows.push({ prompt_id: "99999", minhash: sig0, band: bands0[0].band, bucket: bands0[0].bucket });
    return rows;
  };

  const route = (sqlText: string, values: unknown[]): Record<string, unknown>[] => {
    if (sqlText.includes("from ingest_batches")) return [];
    if (sqlText.includes("from prompt_categories")) return [{ slug: CATEGORY }];
    if (sqlText.includes("update prompt_categories")) return [];
    if (sqlText.includes("pg_advisory_xact_lock")) return [];
    if (sqlText.includes("set local statement_timeout")) return [];
    if (sqlText.includes("insert into category_quota")) return [];
    if (sqlText.includes("from category_quota")) return [{ next_n: 1 }];
    if (sqlText.includes("content_hash = any")) return [];
    if (sqlText.includes("skeleton_hash = any")) return [];
    if (sqlText.includes("join prompt_lsh")) {
      const rows = stepARows(stepACalls);
      stepACalls++;
      return rows;
    }
    if (sqlText.includes("where id = any")) {
      const ids = (values[0] as string[]) ?? [];
      requestedBodyIds.push(...ids);
      return ids.filter((id) => id === "99999").map((id) => ({ prompt_id: id, body: BODY_A }));
    }
    if (sqlText.includes("insert into prompts")) {
      return [{ id: "9001", public_id: `${CATEGORY}-00001` }];
    }
    if (sqlText.includes("insert into prompt_lsh")) return [];
    if (sqlText.includes("update category_quota")) return [];
    if (sqlText.includes("insert into ingest_batches")) return [];
    throw new Error(`unexpected query: ${sqlText}`);
  };

  const runQuery = async (strings: TemplateStringsArray, ...values: unknown[]) => {
    const sqlText = strings.join("?");
    calls.push({ sql: sqlText, params: values });
    return route(sqlText, values);
  };
  const fakeDb = Object.assign(runQuery, {
    begin: async <T>(cb: (tx: typeof runQuery) => Promise<T>): Promise<T> => cb(runQuery),
  });
  const sql = fakeDb as unknown as Sql;

  // Capture the phase log to read the candidate count after the cap.
  const logs: unknown[][] = [];
  const origLog = console.log;
  console.log = (...args: unknown[]) => {
    logs.push(args);
  };
  let result;
  try {
    const rows: IngestRow[] = Array.from({ length: ROWS }, (_, i) => ({
      category: "",
      title: NEW_TITLE,
      text: `${NEW_BODY} Variation ${i}.`,
      useCase: null,
      subTopic: null,
    }));
    result = await processBatch(sql, "00000000-0000-0000-0000-000000000002", "test-agent", CATEGORY, rows);
  } finally {
    console.log = origLog;
  }

  const lshCalls = calls.filter((c) => c.sql.includes("join prompt_lsh"));
  assert.equal(lshCalls.length, 2, "1,600 pairs must run as 2 chunked step-A statements");
  for (const c of lshCalls) {
    assert.ok(!c.sql.includes("p.body"), "step A must not select p.body");
    assert.ok(c.sql.includes("limit 5000"), "each chunk must cap candidates at 5,000");
    assert.ok(
      (c.params[0] as unknown[]).length <= STEP_A_PAIRS_PER_CHUNK,
      "no chunk may carry more than 1,500 pairs",
    );
    assert.equal(
      (c.params[0] as unknown[]).length,
      (c.params[1] as unknown[]).length,
      "bands and buckets must stay paired",
    );
  }
  assert.equal((lshCalls[0].params[0] as unknown[]).length, STEP_A_PAIRS_PER_CHUNK, "first chunk must carry 1,500 pairs");
  const totalPairs = lshCalls.reduce((n, c) => n + (c.params[0] as unknown[]).length, 0);
  assert.equal(totalPairs, ROWS * 10, "chunking must not drop or duplicate pairs");
  // The passing candidate came only from chunk 2 and is the newest of
  // 6,001 merged rows — it reaches step B only if the chunks were merged,
  // sorted newest-first and capped at 5,000.
  assert.deepEqual(requestedBodyIds, ["99999"]);
  assert.ok(result.accepted >= 1, "row 0 must be accepted (passing candidate is a different topic)");
  const phases = logs.find((l) => l[0] === "ingest batch phases");
  assert.ok(phases, "expected the phase log");
  assert.equal(
    (phases[1] as { candidates: number }).candidates,
    MAX_CANDIDATES,
    "merged candidates must be capped at 5,000",
  );
});

test("refreshPromptStatsIfStale refreshes at most once every 10 minutes", async () => {
  const issued: string[] = [];
  const fake = (async (strings: TemplateStringsArray, ..._values: unknown[]) => {
    issued.push(strings.join("?"));
    return [{ id: 1 }];
  }) as unknown as Sql;
  const refreshed = await refreshPromptStatsIfStale(fake);
  assert.equal(refreshed, true);
  assert.equal(issued.length, 1);
  const q = issued[0];
  assert.ok(q.includes("insert into prompt_stats"), "must upsert prompt_stats");
  assert.ok(q.includes("sum(prompt_count)"), "must derive totals from cached category counts");
  assert.ok(q.includes("interval '10 minutes'"), "must only refresh when stale by 10 minutes");
  assert.ok(q.includes("prompt_stats.updated_at <"), "guard must read the cached updated_at");
});
