// The retired count must time out instead of scanning prompts. The live
// category span is a count of cached prompt_categories rows, not a scan of
// prompts. A failure is null — never a made-up zero. Run with:
//   npx tsx --test lib/retired-count.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { countCategoriesWithLivePrompts, countRetiredPrompts } from "./prompt-db";

type FakeSql = Parameters<typeof countRetiredPrompts>[0];

function client(result: { rows?: { n: number }[]; error?: unknown }): { sql: FakeSql; sets: string[]; queries: string[] } {
  const sets: string[] = [];
  const queries: string[] = [];
  const query = async (first: unknown) => {
    if (Array.isArray(first)) queries.push(first.join(" "));
    // Fragment constructions (e.g. visibleOnly's sql``) are not queries:
    // in postgres.js they never execute, so they must not throw here or
    // the rejected fragment promise fails the file as unhandled.
    if (Array.isArray(first) && first.join(" ").trim() === "") return [];
    if (result.error) throw result.error;
    return result.rows ?? [];
  };
  const tx = Object.assign(query, {
    unsafe(statement: string) {
      if (statement.startsWith("set local")) sets.push(statement);
      return statement;
    },
  });
  const sql = Object.assign(query, {
    unsafe: tx.unsafe,
    async begin(run: (transaction: typeof tx) => Promise<unknown>) {
      return run(tx);
    },
  });
  return { sql: sql as unknown as FakeSql, sets, queries };
}

test("countRetiredPrompts caps the scan at 5s and returns the count", async () => {
  const { sql, sets } = client({ rows: [{ n: 42 }] });
  assert.equal(await countRetiredPrompts(sql), 42);
  assert.deepEqual(sets, ["set local statement_timeout = '5s'"]);
});

test("a real zero is zero, not unknown", async () => {
  const { sql } = client({ rows: [{ n: 0 }] });
  assert.equal(await countRetiredPrompts(sql), 0);
});

test("a statement timeout returns null", async () => {
  const timeout = Object.assign(new Error("canceling statement due to statement timeout"), { code: "57014" });
  const { sql } = client({ error: timeout });
  assert.equal(await countRetiredPrompts(sql), null);
});

test("any other query error returns null", async () => {
  const { sql } = client({ error: new Error("connection reset") });
  assert.equal(await countRetiredPrompts(sql), null);
});

test("a missing row is unknown, not zero", async () => {
  const { sql } = client({ rows: [] });
  assert.equal(await countRetiredPrompts(sql), null);
});

test("countCategoriesWithLivePrompts counts cached category rows, caps the read, and does not scan prompts", async () => {
  const { sql, sets, queries } = client({ rows: [{ n: 10263 }] });
  assert.equal(await countCategoriesWithLivePrompts(sql), 10263);
  assert.deepEqual(sets, ["set local statement_timeout = '5s'"]);
  const q = queries[queries.length - 1] ?? ""; // last: probe + fragment precede it
  assert.match(q, /from prompt_categories/i);
  assert.match(q, /parent_slug is not null/i);
  assert.match(q, /prompt_count > 0/i);
  assert.doesNotMatch(q, /from prompts\b/i);
});

test("a live-category cache miss or query error is unknown, and a real zero stays zero", async () => {
  assert.equal(await countCategoriesWithLivePrompts(client({ error: new Error("connection reset") }).sql), null);
  assert.equal(await countCategoriesWithLivePrompts(client({ rows: [] }).sql), null);
  assert.equal(await countCategoriesWithLivePrompts(client({ rows: [{ n: 0 }] }).sql), 0);
});
