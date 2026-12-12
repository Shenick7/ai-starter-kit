// Off-topic stock lines: what is cut, what stays.
// Run with: npx tsx --test lib/stock-lines.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanStockLines, stockRule } from "./stock-lines";

test("drops the professional line outside money prompts", () => {
  const r = cleanStockLines("Plan feed rounds for my rabbits. Consult a qualified professional and check the current rules. Check the feed book weekly.", "animals");
  assert.equal(r.body, "Plan feed rounds for my rabbits. Check the feed book weekly.");
  assert.deepEqual(r.removed.map((x) => x.rule), ["consult-professional"]);
});

test("keeps it in money prompts", () => {
  const body = "Explain a recurring deposit simply. Consult a qualified professional and check the current rules.";
  assert.equal(cleanStockLines(body, "money").changed, false);
});

test("never cuts the first sentence", () => {
  const r = cleanStockLines("Keep it neat, and open on time. Write a plan for my study week.", "learn");
  assert.equal(r.changed, false);
  assert.equal(r.needsRewrite, true);
});

test("glued warnings go everywhere, even money", () => {
  const r = cleanStockLines("Make a savings plan for my shop. Smile at every visitor, and investments carry risk and past returns never promise future returns.", "money");
  assert.equal(r.body, "Make a savings plan for my shop.");
});

test("medical note stays in health, goes in learn", () => {
  const body = "Explain how sleep works. Note: this is general information only, not medical advice.";
  assert.equal(cleanStockLines(body, "health-body").changed, false);
  assert.equal(cleanStockLines(body, "learn").body, "Explain how sleep works.");
});

test("shop chores stay in work, go in home", () => {
  const body = "Plan my weekend cleaning. Keep the bills filed, and match them weekly.";
  assert.equal(cleanStockLines(body, "work").changed, false);
  assert.equal(cleanStockLines(body, "home").body, "Plan my weekend cleaning.");
  assert.equal(cleanStockLines("Plan my tailoring week. Pin the copy on the wall, and check the local trade licence rules.", "create").body, "Plan my tailoring week.");
});

test("travel tips stay in travel, go elsewhere", () => {
  const body = "Plan a day in Mysore. Take photos early, and keep your bag close in crowds.";
  assert.equal(cleanStockLines(body, "travel-trips").changed, false);
  assert.equal(cleanStockLines(body, "work").body, "Plan a day in Mysore.");
});

test("ordinary sentences and general instructions are never matched", () => {
  assert.equal(stockRule("End with one clear next step I can take today."), null);
  assert.equal(stockRule("Consult a qualified professional before you change your dose of insulin today."), null);
  assert.equal(stockRule("Check the feed book against the slips."), null);
});

test("blank brackets and spacing survive", () => {
  const r = cleanStockLines("Write a menu for [shop name].  Serve slowly, and answer in plain words. Add prices.", "learn");
  assert.equal(r.body, "Write a menu for [shop name]. Add prices.");
});
