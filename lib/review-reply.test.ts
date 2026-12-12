import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_REVIEW_INPUT, REVIEW_LANGUAGES, REVIEW_MAX, buildReviewReplyPrompt, starsOf } from "./review-reply";

test("empty boxes leave fill-in brackets", () => {
  const text = buildReviewReplyPrompt(DEFAULT_REVIEW_INPUT);
  assert.ok(text.includes("[your shop name]"));
  assert.ok(text.includes("[paste the customer's review here]"));
  assert.ok(text.includes("[your phone or WhatsApp number]"));
  assert.ok(text.includes("2-star"));
});

test("low stars ask for an apology and an offline fix; high stars do not", () => {
  const low = buildReviewReplyPrompt({ ...DEFAULT_REVIEW_INPUT, stars: "1", contact: "98400 00000" });
  assert.ok(low.includes("Say sorry"));
  assert.ok(low.includes("98400 00000"));
  const high = buildReviewReplyPrompt({ ...DEFAULT_REVIEW_INPUT, stars: "5" });
  assert.ok(!high.includes("Say sorry"));
  assert.ok(high.includes("Invite them back"));
  for (const t of [low, high]) assert.ok(t.includes("Do not offer money, discounts or gifts"));
});

test("inputs are cleaned and capped; bad choices fall back", () => {
  const text = buildReviewReplyPrompt({ shopName: "  Arun   Mobiles ", stars: "9", review: "x".repeat(2000), contact: "", language: "Klingon" });
  assert.ok(text.startsWith("I own Arun Mobiles. A customer left this 3-star"));
  assert.ok(text.includes(`"""${"x".repeat(REVIEW_MAX)}"""`));
  assert.ok(text.includes("the same language the review is written in"));
  assert.equal(starsOf({ ...DEFAULT_REVIEW_INPUT, stars: "abc" }), 3);
  assert.ok((REVIEW_LANGUAGES as readonly string[]).includes(DEFAULT_REVIEW_INPUT.language));
});
