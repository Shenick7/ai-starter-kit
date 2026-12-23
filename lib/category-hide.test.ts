import { test } from "node:test";
import assert from "node:assert/strict";
import type postgres from "postgres";
import { isHiddenCategory, visibleStats } from "./category-hide";
import {
  categorySitemapSlugs,
  listPublicCategories,
  readCategory,
  readHiddenCategoryStats,
  resetHiddenColumnCacheForTests,
  searchPromptPage,
} from "./prompt-db";

type Sql = ReturnType<typeof postgres>;

// The hidden_at probe answers from probeRows wherever it runs, and SQL
// fragment constructions (bound/direction/complete/visibleOnly) never
// consume queued rows: only real select statements do. Search builds
// fragments before probing, so a plain queue misaligns there.
function mockSql(queue: Record<string, unknown>[][], probeRows: Record<string, unknown>[] = [{ ok: 1 }]) {
  const queries: { text: string; values: unknown[] }[] = [];
  const sql = Object.assign(
    (strings: TemplateStringsArray, ...values: unknown[]) => {
      const text = strings.join("?");
      queries.push({ text, values });
      if (text.includes("information_schema")) return Promise.resolve(probeRows);
      if (!text.includes("select")) return Promise.resolve([]);
      return Promise.resolve(queue.shift() ?? []);
    },
    { unsafe: (fragment: string) => fragment },
  );
  return { sql: sql as unknown as Sql, queries };
}

const hasHiddenFilter = (queries: { values: unknown[] }[]) =>
  queries.some((q) => q.values.some((v) => typeof v === "string" && v.includes("hidden_at is null")));

test("visibleStats excludes hidden from public totals, keeps library total", () => {
  const v = visibleStats(10_509_070, 256_497, { categories: 5, prompts: 5_125, free: 125 });
  assert.equal(v.totalCount, 10_503_945);
  assert.equal(v.freeCount, 10_503_945); // all-free: free == visible total
  assert.equal(v.freeCount, v.totalCount);
  assert.equal(v.libraryTotalCount, 10_509_070);
  assert.equal(v.hiddenCategoryCount, 5);
  assert.equal(v.hiddenPromptCount, 5_125);
  assert.equal(visibleStats(100, 10, { categories: 1, prompts: 200, free: 50 }).totalCount, 0);
});

test("isHiddenCategory reads either column shape", () => {
  assert.equal(isHiddenCategory({ hidden_at: new Date() }), true);
  assert.equal(isHiddenCategory({ hiddenAt: "2026-12-16" }), true);
  assert.equal(isHiddenCategory({ hidden_at: null }), false);
  assert.equal(isHiddenCategory(null), false);
});

test("pre-migration fallback: no hidden_at in queries, everything visible", async () => {
  resetHiddenColumnCacheForTests();
  const { sql, queries } = mockSql([[]], []);
  await listPublicCategories(sql, 0, 50);
  assert.equal(hasHiddenFilter(queries), false);
  const stats = mockSql([], []);
  resetHiddenColumnCacheForTests();
  assert.deepEqual(await readHiddenCategoryStats(stats.sql), { categories: 0, prompts: 0, free: 0 });
});

test("lists, category read and sitemap exclude hidden categories", async () => {
  resetHiddenColumnCacheForTests();
  const list = mockSql([[]]);
  await listPublicCategories(list.sql, 0, 50);
  assert.equal(hasHiddenFilter(list.queries), true);

  resetHiddenColumnCacheForTests();
  const read = mockSql([[]]);
  assert.equal(await readCategory(read.sql, "bike-taxi"), null);
  assert.equal(hasHiddenFilter(read.queries), true);

  resetHiddenColumnCacheForTests();
  const sitemap = mockSql([[{ slug: "yoga", lastmod: null }]]);
  const rows = await categorySitemapSlugs(sitemap.sql, 0, 100);
  assert.equal(rows[0].slug, "yoga");
  assert.equal(hasHiddenFilter(sitemap.queries), true);
});

test("search only surfaces visible complete categories", async () => {
  resetHiddenColumnCacheForTests();
  const { sql, queries } = mockSql([[], [], []]);
  await searchPromptPage(sql, "yoga", null, { trigram: true });
  assert.equal(hasHiddenFilter(queries), true);
});

test("hidden stats count complete hidden categories only", async () => {
  resetHiddenColumnCacheForTests();
  const { sql, queries } = mockSql([[{ categories: 5, prompts: "5125", free: "125" }]]);
  assert.deepEqual(await readHiddenCategoryStats(sql), { categories: 5, prompts: 5125, free: 125 });
  assert.match(queries[1].text, /hidden_at is not null/);
});
