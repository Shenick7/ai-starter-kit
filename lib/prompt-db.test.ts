import { test } from "node:test";
import assert from "node:assert/strict";
import type postgres from "postgres";
import { listCategoryPage, listPublicCategories } from "./prompt-db";

type Sql = ReturnType<typeof postgres>;

function mockSql(rows: Record<string, unknown>[] = []) {
  const queries: { text: string; values: unknown[] }[] = [];
  const sql = Object.assign(
    (strings: TemplateStringsArray, ...values: unknown[]) => {
      queries.push({ text: strings.join("?"), values });
      return Promise.resolve(rows);
    },
    { unsafe: (fragment: string) => fragment },
  );
  return { sql: sql as unknown as Sql, queries };
}

test("category pages read every non-retired prompt, 50 at a time", async () => {
  const rows = Array.from({ length: 51 }, (_, i) => ({
    id: i + 1,
    public_id: `yoga-${i + 1}`,
    category: "yoga",
    title: `Title ${i + 1}`,
    body: `Body ${i + 1}`,
    use_case: null,
    sort_key: i + 1,
  }));
  const first = mockSql(rows);
  const page1 = await listCategoryPage(first.sql, "yoga", 1);
  assert.equal(page1.prompts.length, 50);
  assert.equal(page1.prompts[0].id, "yoga-1");
  assert.equal(page1.prompts[0].text, "Body 1");
  assert.equal(page1.nextCursor, "2");
  assert.equal(page1.hasPrev, false);
  assert.match(first.queries[0].text, /not retired/);
  assert.doesNotMatch(first.queries[0].text, /is_free/);
  assert.match(first.queries[0].text, /order by sort_key, id/);
  assert.equal(first.queries[0].values.includes(0), true);

  const second = mockSql(rows.slice(0, 25));
  const page21 = await listCategoryPage(second.sql, "yoga", 21);
  assert.equal(page21.prompts.length, 25);
  assert.equal(page21.nextCursor, null);
  assert.equal(page21.hasPrev, true);
  assert.equal(second.queries[0].values.includes(1000), true);
});

test("public category feed lists complete categories only, ordered by slug", async () => {
  const { sql, queries } = mockSql([]);
  await listPublicCategories(sql, 48, 24);
  // queries[0] is the hidden_at column probe; the feed read is last.
  const feed = queries[queries.length - 1];
  assert.match(feed.text, /parent_slug is not null/);
  assert.match(feed.text, /prompt_count >=/);
  assert.match(feed.text, /free_count >=/);
  assert.match(feed.text, /order by c.slug/);
  assert.equal(feed.values.includes(1025), true);
  assert.equal(feed.values.includes(25), true);
  assert.equal(feed.values.includes(48), true);
  assert.equal(feed.values.includes(24), true);
});
