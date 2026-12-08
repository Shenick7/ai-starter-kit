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
import {
  processBatch,
  MAX_CANDIDATES,
  STEP_A_PAIRS_PER_CHUNK,
  STEP_A_PER_PAIR_CAP,
  STEP_A_MIN_CHUNK,
  HOT_PAIR_ROW_LIMIT,
  HOT_PAIR_SAMPLE,
  type Sql,
} from "./ingest-core";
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

// Bodies that pass the quality floor and do not share a 3-word skeleton.
// Digits all become # in the skeleton, so the unique tokens are letters.
// A one-token suffix is a near-duplicate and never reaches the LSH fetch.
function letterToken(n: number): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz";
  let x = n + 1;
  let s = "";
  while (x > 0) {
    s = alphabet[(x - 1) % 26] + s;
    x = Math.floor((x - 1) / 26);
  }
  return `tok${s}`;
}
function diverseBody(i: number): string {
  const middle = Array.from({ length: 20 }, (_, k) => letterToken(i * 20 + k)).join(" ");
  return `Create a simple checklist for one case with ${middle} and a short plan for each evening.`;
}

type QueryCall = { sql: string; params: unknown[] };

function isHotProbe(sqlText: string): boolean {
  return sqlText.includes("q.bucket::text");
}

function isCandidateFetch(sqlText: string): boolean {
  return sqlText.includes("join prompts p");
}

// The real client runs each chunk inside sql.savepoint, which rolls the
// savepoint back and rethrows when the callback throws. The fake does the
// rethrow; the production rollback is what keeps statement_timeout from
// aborting the ingest transaction.
function asSql(runQuery: (strings: TemplateStringsArray, ...values: unknown[]) => Promise<unknown>): Sql {
  const tx = Object.assign(runQuery, {
    savepoint: async <T>(fn: (sp: typeof runQuery) => Promise<T>): Promise<T> => fn(tx),
  });
  const db = Object.assign(runQuery, {
    begin: async <T>(cb: (inner: typeof tx) => Promise<T>): Promise<T> => cb(tx),
  });
  return db as unknown as Sql;
}

function statementTimeout(): Error {
  return Object.assign(new Error("canceling statement due to statement timeout"), { code: "57014" });
}

function trackQuery(
  calls: QueryCall[],
  route: (sqlText: string, values: unknown[]) => Record<string, unknown>[],
): Sql {
  const runQuery = async (strings: TemplateStringsArray, ...values: unknown[]) => {
    const sqlText = strings.join("?");
    calls.push({ sql: sqlText, params: values });
    return route(sqlText, values);
  };
  return asSql(runQuery);
}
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
    if (sqlText.includes("is_free = true") && sqlText.includes("retired = false")) return [];
    if (sqlText.includes("content_hash = any")) return [];
    if (sqlText.includes("skeleton_hash = any")) return [];
    if (isHotProbe(sqlText)) return [];
    if (isCandidateFetch(sqlText)) {
      // Step A: id + signature only — the mock returns no body field,
      // mirroring the fixed query. An empty probe means no pair is hot.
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

  const sql = trackQuery(calls, route);

  const row: IngestRow = { category: "", title: NEW_TITLE, text: NEW_BODY, useCase: null, subTopic: null };
  const result = await processBatch(sql, "00000000-0000-0000-0000-000000000001", "test-agent", CATEGORY, [row]);

  // Step A never selects a body column. Each kept pair is capped at the
  // newest 200 ids; the 5,000 cap is applied in JS after the merge.
  const lshQuery = calls.find((c) => isCandidateFetch(c.sql));
  assert.ok(lshQuery, "expected the LSH candidate query to run");
  assert.ok(!lshQuery.sql.includes("p.body"), "step A must not select p.body");
  assert.equal(lshQuery.params[2], STEP_A_PER_PAIR_CAP, "each kept pair is capped at 200 newest ids");
  assert.ok(lshQuery.sql.includes("order by l.prompt_id desc"), "the per-pair cap keeps the newest ids");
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
  // Bodies are distinct, so the in-batch 3-word check keeps every row and
  // step A still sees all 1,600 pairs.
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
    if (sqlText.includes("is_free = true") && sqlText.includes("retired = false")) return [];
    if (sqlText.includes("content_hash = any")) return [];
    if (sqlText.includes("skeleton_hash = any")) return [];
    if (isHotProbe(sqlText)) return [];
    if (isCandidateFetch(sqlText)) {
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

  const sql = trackQuery(calls, route);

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
      // Row 0 keeps NEW_BODY so its signature matches the passing candidate.
      // The rest are distinct enough to stay under the 3-word near-duplicate gate.
      text: i === 0 ? NEW_BODY : diverseBody(i),
      useCase: null,
      subTopic: null,
    }));
    result = await processBatch(sql, "00000000-0000-0000-0000-000000000002", "test-agent", CATEGORY, rows);
  } finally {
    console.log = origLog;
  }

  const lshCalls = calls.filter((c) => isCandidateFetch(c.sql));
  assert.equal(lshCalls.length, 2, "1,600 pairs must run as 2 chunked step-A statements");
  for (const c of lshCalls) {
    assert.ok(!c.sql.includes("p.body"), "step A must not select p.body");
    assert.equal(c.params[2], STEP_A_PER_PAIR_CAP, "each kept pair is capped at 200 newest ids");
    assert.ok(c.sql.includes("order by l.prompt_id desc"), "the per-pair cap keeps the newest ids");
    assert.ok(c.sql.includes("select distinct"), "duplicate pairs in a chunk are fetched once");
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

function answerBookkeeping(sqlText: string): Record<string, unknown>[] | undefined {
  if (sqlText.includes("from ingest_batches")) return [];
  if (sqlText.includes("from prompt_categories")) return [{ slug: CATEGORY }];
  if (sqlText.includes("update prompt_categories")) return [];
  if (sqlText.includes("pg_advisory_xact_lock")) return [];
  if (sqlText.includes("set local statement_timeout")) return [];
  if (sqlText.includes("insert into category_quota")) return [];
  if (sqlText.includes("from category_quota")) return [{ next_n: 1 }];
  if (sqlText.includes("is_free = true") && sqlText.includes("retired = false")) return [];
  if (sqlText.includes("content_hash = any")) return [];
  if (sqlText.includes("skeleton_hash = any")) return [];
  if (sqlText.includes("insert into prompts")) return [{ id: "9001", public_id: `${CATEGORY}-00001` }];
  if (sqlText.includes("insert into prompt_lsh")) return [];
  if (sqlText.includes("update category_quota")) return [];
  if (sqlText.includes("insert into ingest_batches")) return [];
  return undefined;
}

async function withPhases<T>(fn: () => Promise<T>): Promise<{
  result: T;
  phases?: { hot_pairs_sampled?: number; candidates?: number };
  warns: unknown[][];
}> {
  const logs: unknown[][] = [];
  const warns: unknown[][] = [];
  const origLog = console.log;
  const origWarn = console.warn;
  console.log = (...args: unknown[]) => {
    logs.push(args);
  };
  console.warn = (...args: unknown[]) => {
    warns.push(args);
  };
  try {
    const result = await fn();
    const found = logs.find((entry) => entry[0] === "ingest batch phases");
    return {
      result,
      phases: found?.[1] as { hot_pairs_sampled?: number; candidates?: number } | undefined,
      warns,
    };
  } finally {
    console.log = origLog;
    console.warn = origWarn;
  }
}

test("hot pairs over 200 rows are sampled at 200, kept pairs stay newest-first, and a cold band still rejects a near-duplicate", async () => {
  const newSig = minhashSignature(shingles(skeletonText(normalizeBody(NEW_BODY))));
  const bands = lshBands(newSig);
  const hot = bands[0];
  const cold = bands[1];
  const hotKey = `${hot.band}:${hot.bucket.toString()}`;
  const coldKey = `${cold.band}:${cold.bucket.toString()}`;

  const calls: QueryCall[] = [];
  const route = (sqlText: string, values: unknown[]): Record<string, unknown>[] => {
    const booked = answerBookkeeping(sqlText);
    if (booked) return booked;
    if (isHotProbe(sqlText)) {
      assert.equal(values[2], HOT_PAIR_ROW_LIMIT + 1, "the probe stops after 201 index hits");
      assert.equal(values[3], HOT_PAIR_ROW_LIMIT, "a pair with more than 200 rows is hot");
      assert.ok(sqlText.includes("select distinct"), "duplicate pairs are probed once");
      assert.ok(!sqlText.includes("join prompts"), "the probe must not join prompts");
      assert.ok(!sqlText.includes("order by"), "the probe must stop early, not sort the bucket");
      return [{ band: hot.band, bucket: hot.bucket.toString() }];
    }
    if (isCandidateFetch(sqlText)) {
      const fetchedBands = values[0] as number[];
      const fetchedBuckets = values[1] as string[];
      assert.ok(sqlText.includes("select distinct"), "duplicate pairs are fetched once");
      assert.ok(!sqlText.includes("p.body"), "step A must not select p.body");
      const keys = fetchedBands.map((band, i) => `${band}:${fetchedBuckets[i]}`);
      if (sqlText.includes("order by l.prompt_id desc")) {
        assert.equal(values[2], STEP_A_PER_PAIR_CAP, "each kept pair is capped at 200 newest ids");
        assert.ok(!keys.includes(hotKey), "the ordered fetch is only the cold pair");
        assert.ok(keys.includes(coldKey), "a cold band is still a candidate source");
        return [{ prompt_id: "1001", minhash: newSig, band: cold.band, bucket: cold.bucket, title: NEW_TITLE, category: CATEGORY }];
      }
      assert.equal(values[2], HOT_PAIR_SAMPLE, "a hot pair is sampled at 200 index entries");
      assert.ok(!sqlText.includes("order by"), "a hot sample must not sort the bucket");
      assert.ok(keys.includes(hotKey), "the hot pair is sampled, not skipped");
      assert.ok(!keys.includes(coldKey), "the sample fetch is only the hot pair");
      return [];
    }
    if (sqlText.includes("where id = any")) return [{ prompt_id: "1001", body: NEW_BODY, title: NEW_TITLE, category: CATEGORY }];
    throw new Error(`unexpected query: ${sqlText}`);
  };

  const { result, phases } = await withPhases(() =>
    processBatch(trackQuery(calls, route), "00000000-0000-0000-0000-000000000003", "test-agent", CATEGORY, [
      { category: "", title: NEW_TITLE, text: NEW_BODY, useCase: null, subTopic: null },
    ]),
  );
  assert.equal(result.accepted, 0);
  assert.equal(result.rejected["near-duplicate"], 1);
  assert.equal(phases?.hot_pairs_sampled, 1, "the batch log counts distinct hot pairs that were sampled");
});

test("a chunk of only hot pairs samples them instead of skipping", async () => {
  const calls: QueryCall[] = [];
  const route = (sqlText: string, values: unknown[]): Record<string, unknown>[] => {
    const booked = answerBookkeeping(sqlText);
    if (booked) return booked;
    if (isHotProbe(sqlText)) {
      const bands = values[0] as number[];
      const buckets = values[1] as string[];
      return bands.map((band, i) => ({ band, bucket: buckets[i] }));
    }
    if (isCandidateFetch(sqlText)) {
      assert.equal(values[2], HOT_PAIR_SAMPLE, "each hot pair is sampled at 200");
      assert.ok(!sqlText.includes("order by"), "a hot sample must not sort the bucket");
      assert.ok(!sqlText.includes("p.body"), "step A must not select p.body");
      return [];
    }
    if (sqlText.includes("where id = any")) return [];
    throw new Error(`unexpected query: ${sqlText}`);
  };

  const { result, phases } = await withPhases(() =>
    processBatch(trackQuery(calls, route), "00000000-0000-0000-0000-000000000004", "test-agent", CATEGORY, [
      { category: "", title: NEW_TITLE, text: NEW_BODY, useCase: null, subTopic: null },
    ]),
  );
  assert.equal(calls.filter((c) => isCandidateFetch(c.sql)).length, 1, "hot pairs are sampled in one fetch");
  assert.equal(phases?.hot_pairs_sampled, 10, "one row has 10 bands, all hot");
  assert.equal(result.accepted, 1, "exact-hash dedupe still ran; there was no library duplicate");
  assert.deepEqual(result.rejected, {});
});

test("a statement timeout halves the chunk down to the 100-pair floor", async () => {
  // 11 rows x 10 bands = 110 pairs. The 110-pair probe times out; the two
  // halves (55) are at or under the floor and run.
  const ROWS = 11;
  const calls: QueryCall[] = [];
  const probeSizes: number[] = [];
  const fetchBuckets: string[] = [];
  const route = (sqlText: string, values: unknown[]): Record<string, unknown>[] => {
    const booked = answerBookkeeping(sqlText);
    if (booked) return booked;
    const width = ((values[0] as unknown[]) ?? []).length;
    if (isHotProbe(sqlText)) {
      probeSizes.push(width);
      if (width > STEP_A_MIN_CHUNK) throw statementTimeout();
      return [];
    }
    if (isCandidateFetch(sqlText)) {
      assert.ok(width <= STEP_A_MIN_CHUNK, "a timed-out chunk must be halved before the fetch");
      fetchBuckets.push(...(values[1] as string[]));
      return [];
    }
    if (sqlText.includes("where id = any")) return [];
    throw new Error(`unexpected query: ${sqlText}`);
  };

  const rows: IngestRow[] = Array.from({ length: ROWS }, (_, i) => ({
    category: "",
    title: NEW_TITLE,
    text: diverseBody(i),
    useCase: null,
    subTopic: null,
  }));
  const expected: string[] = [];
  for (const row of rows) {
    const sig = minhashSignature(shingles(skeletonText(normalizeBody(row.text))));
    for (const b of lshBands(sig)) expected.push(b.bucket.toString());
  }

  const { result, warns } = await withPhases(() =>
    processBatch(trackQuery(calls, route), "00000000-0000-0000-0000-000000000005", "test-agent", CATEGORY, rows),
  );
  assert.deepEqual(probeSizes, [110, 55, 55], "110 times out, then each half is attempted once");
  assert.deepEqual(fetchBuckets, expected, "halving must not drop or duplicate pairs");
  assert.equal(warns.length, 1);
  assert.equal(warns[0][0], "ingest lsh chunk timed out; halving");
  assert.equal((warns[0][1] as { pairs: number }).pairs, 110);
  assert.ok(result.accepted >= 1);
});

test("a timeout at the 100-pair floor fails the batch without halving", async () => {
  // 10 rows x 10 bands = 100 pairs, exactly the floor.
  let probes = 0;
  const route = (sqlText: string, values: unknown[]): Record<string, unknown>[] => {
    const booked = answerBookkeeping(sqlText);
    if (booked) return booked;
    if (isHotProbe(sqlText)) {
      probes++;
      throw statementTimeout();
    }
    throw new Error(`unexpected query: ${sqlText}`);
  };
  const rows: IngestRow[] = Array.from({ length: 10 }, (_, i) => ({
    category: "",
    title: NEW_TITLE,
    text: diverseBody(i),
    useCase: null,
    subTopic: null,
  }));
  await assert.rejects(
    () => processBatch(trackQuery([], route), "00000000-0000-0000-0000-000000000006", "test-agent", CATEGORY, rows),
    /canceling statement due to statement timeout/,
  );
  assert.equal(probes, 1, "a chunk at the floor is not split");
});

test("a non-timeout database error is not retried", async () => {
  // 11 rows would be halved if SQLSTATE 57014 were retried for every cancel.
  let probes = 0;
  const route = (sqlText: string, values: unknown[]): Record<string, unknown>[] => {
    const booked = answerBookkeeping(sqlText);
    if (booked) return booked;
    if (isHotProbe(sqlText)) {
      probes++;
      throw Object.assign(new Error("canceling statement due to user request"), { code: "57014" });
    }
    throw new Error(`unexpected query: ${sqlText}`);
  };
  const rows: IngestRow[] = Array.from({ length: 11 }, (_, i) => ({
    category: "",
    title: NEW_TITLE,
    text: diverseBody(i),
    useCase: null,
    subTopic: null,
  }));
  await assert.rejects(
    () => processBatch(trackQuery([], route), "00000000-0000-0000-0000-000000000007", "test-agent", CATEGORY, rows),
    /canceling statement due to user request/,
  );
  assert.equal(probes, 1);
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
