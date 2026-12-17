// Run with: npx tsx --test lib/listing-corrections.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyListingCorrection, listingLastChecked } from "./listing-corrections";

const LIVE_FREE_PLAN =
  "Every feature is free on the Basic plan with 15 free AI points and no time limit. Pro is $3/teacher/month with 300 AI points a month.";

const UPDATED_FREE_PLAN =
  "Every feature is free on the Basic plan with no time limit, and new free accounts get 5 AI points, given once. Pro is $4/teacher/month (or $18 for 6 months, or $30/year) with 300 AI points a month. School seats are $3/teacher/month, from 5 teachers.";

test("edform free-plan text uses the 16 Dec 2026 prices", () => {
  const e = applyListingCorrection({ slug: "edform", freePlan: LIVE_FREE_PLAN, name: "Edform" });
  assert.equal(e.freePlan, UPDATED_FREE_PLAN);
  assert.doesNotMatch(e.freePlan, /15 free AI points/);
  assert.doesNotMatch(e.freePlan, /\$3\/teacher\/month with 300/);
  assert.equal(e.name, "Edform");
  assert.equal(e.slug, "edform");
  assert.equal(listingLastChecked("edform", "Nov 2026"), "Dec 2026");
});

test("other tools keep their free-plan text and checked date", () => {
  const e = { slug: "chatgpt", freePlan: "Free plan text", name: "ChatGPT" };
  assert.equal(applyListingCorrection(e), e);
  assert.equal(listingLastChecked("chatgpt", "Nov 2026"), "Nov 2026");
});
