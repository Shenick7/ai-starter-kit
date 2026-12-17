import { test } from "node:test";
import assert from "node:assert/strict";
import { STATEMENTS, createdObjectName, missingStatements } from "./prompt-schema";

test("every schema statement names the object it creates", () => {
  for (const s of STATEMENTS) assert.ok(createdObjectName(s), s.slice(0, 60));
  assert.equal(createdObjectName("create extension if not exists pg_trgm"), "pg_trgm");
  assert.equal(createdObjectName("create index if not exists prompts_search_idx on prompts using gin (search_vector)"), "prompts_search_idx");
});

test("existing tables and indexes are skipped, so no table lock is taken", () => {
  const all = new Set(STATEMENTS.map((s) => createdObjectName(s)!));
  assert.deepEqual(missingStatements(STATEMENTS, all), []);
});

test("a missing index is still created", () => {
  const existing = new Set(STATEMENTS.map((s) => createdObjectName(s)!).filter((n) => n !== "prompts_search_idx"));
  const todo = missingStatements(STATEMENTS, existing);
  assert.equal(todo.length, 1);
  assert.match(todo[0], /prompts_search_idx/);
});

test("add-column statements are named table.column and skipped once the column exists", () => {
  const alters = STATEMENTS.filter((s) => /^alter table/i.test(s));
  assert.ok(alters.length >= 2);
  assert.deepEqual(alters.map((s) => createdObjectName(s)), ["prompt_categories.hidden_at", "prompt_categories.hidden_reason"]);
  const all = new Set(STATEMENTS.map((s) => createdObjectName(s)!));
  assert.deepEqual(missingStatements(STATEMENTS, all), []);
  all.delete("prompt_categories.hidden_reason");
  const todo = missingStatements(STATEMENTS, all);
  assert.equal(todo.length, 1);
  assert.match(todo[0], /hidden_reason/);
});
