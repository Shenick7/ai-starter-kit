// Regression tests for the 16 Dec 2026 P0: /prompts/search?q=ai+prompts+for+teachers
// timed out during prompt-search-v2 cache revalidation. Filler-word dropping
// already landed on main via searchQueryForDb (lib/search-query.ts); this
// covers that path end to end plus the trigram title-branch gate.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fullTextSearchPlan, FTS_MULTI_TIMEOUT_MS, FTS_SINGLE_TIMEOUT_MS, statementBudgetLeft, toPrefixTsquery, useTitleBranch } from "./prompt-db";
import { searchQueryForDb } from "./search-query";

test("filler words are dropped before the tsquery (P0 query)", () => {
  assert.equal(toPrefixTsquery(searchQueryForDb("ai prompts for teachers")), "teachers:*");
  assert.equal(toPrefixTsquery(searchQueryForDb("chatgpt prompts for my bakery")), "bakery:*");
});

test("meaningful multi-word queries keep AND-of-prefixes semantics", () => {
  assert.equal(toPrefixTsquery(searchQueryForDb("diwali poster")), "diwali:* & poster:*");
  assert.equal(toPrefixTsquery("yoga"), "yoga:*");
  assert.equal(toPrefixTsquery("annaprashan"), "annaprashan:*");
});

test("a query of only filler words still searches something", () => {
  assert.equal(searchQueryForDb("ai prompts"), "ai prompts");
});

test("no searchable words returns null", () => {
  assert.equal(toPrefixTsquery("!!!"), null);
  assert.equal(toPrefixTsquery(""), null);
});

test("trigram title branch only runs for single-word queries", () => {
  assert.equal(useTitleBranch("ai prompts for teachers", true), false);
  assert.equal(useTitleBranch("diwali poster", true), false);
  assert.equal(useTitleBranch("teachers", true), true);
  assert.equal(useTitleBranch("annaprashan", true), true);
  assert.equal(useTitleBranch("teachers", false), false);
  assert.equal(useTitleBranch("ai", true), false);
});

test("head terms are one word before the title branch is chosen", () => {
  const teachers = searchQueryForDb("prompts for teachers");
  assert.equal(teachers, "teachers");
  assert.equal(useTitleBranch(teachers, true), true);
  assert.equal(useTitleBranch(searchQueryForDb("ai prompts for students"), true), true);
  assert.equal(useTitleBranch(searchQueryForDb("diwali poster"), true), false);
});

test("single words walk ids first and rare words retry on the GIN fence", () => {
  assert.deepEqual(fullTextSearchPlan("teachers", 1), { ftsFence: false, timeoutMs: FTS_SINGLE_TIMEOUT_MS });
  assert.equal(fullTextSearchPlan("prompt", 1).ftsFence, false);
  assert.equal(fullTextSearchPlan("chatgpt", 1).ftsFence, false);
  assert.equal(fullTextSearchPlan("moms", 2).ftsFence, true);
  assert.equal(fullTextSearchPlan(searchQueryForDb("prompts for teachers"), 1).ftsFence, false);
  assert.ok(FTS_SINGLE_TIMEOUT_MS <= 2500);
  assert.ok(FTS_SINGLE_TIMEOUT_MS < 1000);
});

test("multi-word ANDs use the GIN fence first", () => {
  assert.equal(fullTextSearchPlan("diwali poster", 1).ftsFence, true);
  assert.equal(fullTextSearchPlan("diwali poster", 1).timeoutMs, FTS_MULTI_TIMEOUT_MS);
  assert.equal(fullTextSearchPlan("instagram caption", 1).ftsFence, true);
  assert.equal(fullTextSearchPlan("email marketing", 2).ftsFence, false);
  assert.equal(fullTextSearchPlan(searchQueryForDb("email to my boss"), 1).ftsFence, true);
  assert.ok(FTS_MULTI_TIMEOUT_MS <= 2500);
});

test("a title read cannot be given more time than the attempt has left", () => {
  assert.equal(statementBudgetLeft(1500, 1_000, 1_000), 1500);
  assert.equal(statementBudgetLeft(1500, 1_000, 1_400), 1100);
  assert.equal(statementBudgetLeft(600, 1_000, 1_900), 200);
  assert.ok(statementBudgetLeft(1500, 1_000, 1_200) <= 1500);
});
