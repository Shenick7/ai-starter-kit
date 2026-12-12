// Run with: npx tsx --test lib/blanks.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { fillBlanks, findBlanks, MAX_BLANKS, parseBlankValues, setBlankValue, BLANKS_LIMIT } from "./blanks";

const sample = "Write a first email from [your name] at [company] to [buyer's role]. Sign it as [Your Name].";

test("finds distinct blanks in order, ignoring case repeats", () => {
  assert.deepEqual(findBlanks(sample), ["your name", "company", "buyer's role"]);
});

test("a prompt without blanks has none", () => {
  assert.deepEqual(findBlanks("Give me 5 ideas for a bakery post."), []);
});

test("number-only brackets and over-long brackets are not blanks", () => {
  assert.deepEqual(findBlanks("Step [1] then [2]. " + "[" + "x".repeat(80) + "]"), []);
});

test("caps the number of blanks", () => {
  const text = Array.from({ length: 12 }, (_, i) => `[field ${i}]`).join(" ");
  assert.equal(findBlanks(text).length, MAX_BLANKS);
});

test("fills every copy of a blank, whatever its case", () => {
  assert.equal(
    fillBlanks(sample, { "your name": "Shenick", company: "Arihant Auto Parts" }),
    "Write a first email from Shenick at Arihant Auto Parts to [buyer's role]. Sign it as Shenick.",
  );
});

test("empty values leave the blank as it was", () => {
  assert.equal(fillBlanks(sample, { "your name": "   " }), sample);
});

test("typed text with $ signs is kept as typed", () => {
  assert.equal(fillBlanks("Price: [price]", { price: "$5 or $$10" }), "Price: $5 or $$10");
});

test("stored details are read safely", () => {
  assert.deepEqual(parseBlankValues(null), {});
  assert.deepEqual(parseBlankValues("not json"), {});
  assert.deepEqual(parseBlankValues("[1,2]"), {});
  assert.deepEqual(parseBlankValues(JSON.stringify({ City: "Ambur", x: 5, empty: "  " })), { city: "Ambur" });
  assert.equal(parseBlankValues(JSON.stringify({ a: "y".repeat(500) })).a.length, 120);
});

test("setting a detail stores it under its lower-case name and empty removes it", () => {
  const one = setBlankValue({}, "City", "Ambur");
  assert.deepEqual(one, { city: "Ambur" });
  assert.equal(fillBlanks("Shop in [city], [City].", one), "Shop in Ambur, Ambur.");
  assert.deepEqual(setBlankValue(one, "city", ""), {});
});

test("keeps at most the newest stored details", () => {
  let v: Record<string, string> = {};
  for (let i = 0; i < BLANKS_LIMIT + 5; i++) v = setBlankValue(v, `k${i}`, "v");
  assert.equal(Object.keys(v).length, BLANKS_LIMIT);
  assert.ok(v[`k${BLANKS_LIMIT + 4}`]);
  assert.equal(v.k0, undefined);
});
