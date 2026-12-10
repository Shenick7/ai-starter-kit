// The retired count must time out instead of scanning prompts, and a
// failure is null — never a made-up zero. Run with:
//   npx tsx --test lib/retired-count.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { countRetiredPrompts } from "./prompt-db";

type FakeSql = Parameters<typeof countRetiredPrompts>[0];

function client(result: { rows?: { n: number }[]; error?: unknown }): { sql: FakeSql; sets: string[] } {
  const sets: string[] = [];
  const query = async () => {
    if (result.error) throw result.error;
    return result.rows ?? [];
  };
  const tx = Object.assign(query, {
    async unsafe(statement: string) {
      sets.push(statement);
    },
  });
  const sql = {
    async begin(run: (transaction: typeof query & { unsafe: (statement: string) => Promise<void> }) => Promise<unknown>) {
      return run(tx);
    },
  };
  return { sql: sql as unknown as FakeSql, sets };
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
