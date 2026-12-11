import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanJainLines, isJainTopic, splitSentences } from "./jain-line";

test("Jain categories are never touched", () => {
  assert.ok(isJainTopic("jain-restaurant"));
  assert.ok(isJainTopic("paryushan"));
  assert.ok(isJainTopic("jain-food-abroad"));
  assert.ok(!isJainTopic("ujjain-travel"));
  const body = "Plan my week of meals. Keep a jain food option ready.";
  assert.equal(cleanJainLines(body, "jain-restaurant", "work").changed, false);
});

test("short 'a jain food option' filler is dropped from business prompts", () => {
  const body = "Write a weekly menu for my Chinese restaurant with prices. Share a jain food option with the team.";
  const r = cleanJainLines(body, "chinese-restaurant", "work");
  assert.equal(r.body, "Write a weekly menu for my Chinese restaurant with prices.");
  assert.equal(r.removed[0].rule, "template");
});

test("stock travel line is dropped, the rest stays word for word", () => {
  const body = "Plan a 7-day Alaska cruise for two adults. Ask about jain options at each stop, and carry a small snack. Keep the budget under [amount].";
  const r = cleanJainLines(body, "alaska-cruise", "travel-trips");
  assert.equal(r.body, "Plan a 7-day Alaska cruise for two adults. Keep the budget under [amount].");
  assert.equal(r.removed[0].rule, "travel-filler");
});

test("a Jain version of a meat dish is a contradiction", () => {
  const body = "Give me a recipe for chicken tikka for [number] people. For a jain version, skip the onion and garlic.";
  const r = cleanJainLines(body, "chicken-tikka", "food");
  assert.equal(r.body, "Give me a recipe for chicken tikka for [number] people.");
  assert.equal(r.removed[0].rule, "contradiction");
});

test("ordinary Jain notes in food and Indian travel prompts stay", () => {
  const recipe = "Give me a recipe for adai for breakfast. Skip onion and garlic for a jain version and add extra ginger instead.";
  assert.equal(cleanJainLines(recipe, "adai", "food").changed, false);
  const trip = "Plan 3 days in Jaisalmer. Include easy options for jain vegetarian food and clean drinking water.";
  assert.equal(cleanJainLines(trip, "jaisalmer-travel", "travel-trips").changed, false);
});

test("any Jain line in an unrelated group is dropped", () => {
  const body = "Help me set up my Chromecast with my TV. Make sure every suggestion suits a strict jain vegetarian family.";
  const r = cleanJainLines(body, "chromecast-guide", "learn");
  assert.equal(r.body, "Help me set up my Chromecast with my TV.");
  assert.equal(r.removed[0].rule, "off-group");
  // "more" still mixes travel and food, so only the stock rules apply there.
  assert.equal(cleanJainLines(body, "chromecast-guide", "more").changed, false);
  // Food apps keep Jain notes whatever their group.
  const app = "Help me order dinner on Zomato. Add a gentle reminder to check the jain options before ordering.";
  assert.equal(cleanJainLines(app, "zomato-app", "work").changed, false);
});

test("Jain heritage sites keep their Jain lines", () => {
  const body = "Plan a day at Khandagiri Caves for my family. Mention jain food options near the caves.";
  assert.equal(cleanJainLines(body, "khandagiri-caves", "learn").changed, false);
});

test("the first sentence is never cut, only flagged", () => {
  const body = "Share a jain food option with the team. Then list three specials.";
  const r = cleanJainLines(body, "chinese-restaurant", "work");
  assert.equal(r.changed, false);
  assert.equal(r.needsRewrite, true);
});

test("sentence split keeps punctuation and brackets", () => {
  assert.deepEqual(splitSentences("One [a] thing. Two! Three"), ["One [a] thing. ", "Two! ", "Three"]);
});
