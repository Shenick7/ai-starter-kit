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
import { processBatch, type Sql } from "./ingest-core";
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
