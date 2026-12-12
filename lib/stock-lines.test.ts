// Off-topic stock lines: what is cut, what stays.
// Run with: npx tsx --test lib/stock-lines.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanStockLines, stockRule } from "./stock-lines";

test("drops the professional line in craft prompts", () => {
  const r = cleanStockLines("Plan a veneer panel. Consult a qualified professional and check the current rules. Sand the edge smooth.", "create");
  assert.equal(r.body, "Plan a veneer panel. Sand the edge smooth.");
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

test("glued warnings lose the chore everywhere; money keeps the warning alone", () => {
  const glued = "Make a savings plan for my shop. Smile at every visitor, and investments carry risk and past returns never promise future returns.";
  assert.equal(cleanStockLines(glued, "money").body, "Make a savings plan for my shop. Investments carry risk, and past returns never promise future returns.");
  assert.equal(cleanStockLines(glued, "work").body, "Make a savings plan for my shop.");
});

test("medical and legal notes always stay", () => {
  assert.equal(cleanStockLines("Plan my toddler's speech games. Note: this is general information only, not medical advice.", "learn").changed, false);
  assert.equal(cleanStockLines("Draft a rent note. Note: this is general information only, not legal advice.", "home").changed, false);
});

test("professional line stays in family and animals, goes in craft", () => {
  const body = "Plan my week. Consult a qualified professional and check the current rules.";
  assert.equal(cleanStockLines(body, "family").changed, false);
  assert.equal(cleanStockLines(body, "animals").changed, false);
  assert.equal(cleanStockLines(body, "create").body, "Plan my week.");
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

test("money prompts keep the investment warning as a clean sentence", async () => {
  const { cleanStockLines, INVESTMENT_RISK_LINE } = await import("./stock-lines");
  const body = "Explain how a minor's investment account works. Use simple words. Stay tidy, and investments carry risk and past returns never promise future returns.";
  const money = cleanStockLines(body, "money");
  assert.equal(money.body, `Explain how a minor's investment account works. Use simple words. ${INVESTMENT_RISK_LINE}`);
  assert.equal(money.removed[0].rule, "glued-warning");
  const study = cleanStockLines(body, "learn");
  assert.equal(study.body, "Explain how a minor's investment account works. Use simple words.");
});

test("no second warning when the prompt already has one", async () => {
  const { cleanStockLines } = await import("./stock-lines");
  const body = "Plan my first SIP. Investments carry risk and past returns never promise future returns. Count it, and investments carry risk and past returns never promise future returns.";
  const out = cleanStockLines(body, "money");
  assert.equal(out.body, "Plan my first SIP. Investments carry risk and past returns never promise future returns.");
});
