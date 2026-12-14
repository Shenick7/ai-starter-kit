// New hand-written categories: indexing gate, search phrases, and the sitemap list.
// Run with: npx tsx --test lib/hand-written-categories.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { passesIndexGate, isHandWrittenCategory, INDEX_GATE_MIN_FREE, INDEX_GATE_MAX_SAME_OPENING_SHARE } from "./seo-index-gate";
import { PROMPT_CATEGORIES } from "./prompt-categories";
import { FREE_ONLY_CATEGORY_SLUGS } from "./free-only-categories";
import { fallbackIsFreeOnly } from "./prompt-fallback";
import { bestPrompts, categoryQueryMatch } from "./search-best";
import { groupForSlug } from "./prompt-groups";
import { FESTIVAL_OFFER_POST_PROMPTS } from "./prompts-data/festival-offer-post";
import { VEHICLE_SERVICE_SCHEDULE_PROMPTS } from "./prompts-data/vehicle-service-schedule";
import type { Prompt } from "./prompt-types";

function opening(text: string): string {
  return text.trim().toLowerCase().split(/\s+/).slice(0, 4).join(" ");
}

function sameOpeningShare(prompts: readonly Prompt[]): number {
  const openings = prompts.map((p) => opening(p.text));
  const counts = new Map<string, number>();
  for (const item of openings) counts.set(item, (counts.get(item) || 0) + 1);
  const shared = openings.filter((item) => (counts.get(item) || 0) > 1).length;
  return openings.length === 0 ? 1 : shared / openings.length;
}

function freeOf(prompts: readonly Prompt[]): Prompt[] {
  return prompts.filter((p) => Number(p.id.split("-").pop()) <= 25);
}

const CASES: { slug: string; prompts: readonly Prompt[]; query: string }[] = [
  { slug: "festival-offer-post", prompts: FESTIVAL_OFFER_POST_PROMPTS, query: "festival offer post" },
  { slug: "vehicle-service-schedule", prompts: VEHICLE_SERVICE_SCHEDULE_PROMPTS, query: "plan a 10,000 km service schedule" },
];

test("the two new categories pass the indexing gate", () => {
  for (const item of CASES) {
    const free = freeOf(item.prompts);
    const share = sameOpeningShare(free);
    assert.ok(free.length >= INDEX_GATE_MIN_FREE, `${item.slug} free count ${free.length}`);
    assert.ok(share <= INDEX_GATE_MAX_SAME_OPENING_SHARE, `${item.slug} same-opening share ${share}`);
    assert.equal(passesIndexGate({ freeCount: free.length, sameOpeningShare: share }), true);
    assert.equal(isHandWrittenCategory(item.slug), true);
    for (const prompt of free) {
      assert.ok(prompt.title.trim().length > 0, prompt.id);
      assert.ok(prompt.text.trim().split(/\s+/).length >= 15, prompt.id);
      assert.equal(prompt.category, item.slug);
      assert.doesNotMatch(`${prompt.title} ${prompt.text}`, /jain food/i);
    }
  }
});

test("site search text finds both new categories", () => {
  for (const item of CASES) {
    const category = PROMPT_CATEGORIES.find((c) => c.slug === item.slug);
    assert.ok(category, item.slug);
    assert.equal(categoryQueryMatch(item.query, { name: category.label, slug: category.slug, blurb: category.blurb }), true);
    const hits = bestPrompts(item.query, freeOf(item.prompts), () => category.label);
    assert.ok(hits.length > 0, item.query);
  }
  const festival = PROMPT_CATEGORIES.find((c) => c.slug === "festival-offer-post");
  const vehicle = PROMPT_CATEGORIES.find((c) => c.slug === "vehicle-service-schedule");
  assert.match(festival?.label.toLowerCase() || "", /festival offer post/);
  assert.match(`${vehicle?.label} ${vehicle?.blurb}`, /10,000 km service schedule/);
  assert.match(vehicle?.blurb || "", /Plan a 10,000 km service schedule/);
});

test("free-only slugs match the exported catalog and have a group", () => {
  const fromData = PROMPT_CATEGORIES.filter((c) => fallbackIsFreeOnly(c.slug)).map((c) => c.slug).sort();
  assert.deepEqual([...FREE_ONLY_CATEGORY_SLUGS].sort(), fromData);
  assert.equal(groupForSlug("festival-offer-post").slug, "faith");
  assert.equal(groupForSlug("vehicle-service-schedule").slug, "life");
});

test("the signup block sits on the homepage and the live-counts page", () => {
  const read = (path: string) => readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), "utf8");
  const home = read("app/page.tsx");
  const counts = read("app/largest-ai-prompt-library/page.tsx");
  assert.match(home, /<NewsletterSignup source="home" headingId="home-newsletter" \/>/);
  const heroEnd = home.indexOf("</section>");
  const signupAt = home.indexOf("<NewsletterSignup");
  assert.ok(heroEnd > 0 && signupAt > heroEnd, "signup follows the hero");
  assert.match(counts, /<NewsletterSignup source="world-record" headingId="counts-newsletter" \/>/);
  assert.match(read("components/Forms.tsx"), /Get the best new AI prompts every Tuesday, free/);
  assert.match(read("components/Forms.tsx"), /Free, and you can unsubscribe anytime/);
  assert.match(read("components/Forms.tsx"), /\/api\/subscribe/);
});
