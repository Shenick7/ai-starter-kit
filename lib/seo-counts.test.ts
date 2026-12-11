import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import {
  BANNED_CLAIM,
  categoryDescription,
  categoryTitle,
  collectionsHubDescription,
  collectionsHubTitle,
  categoryFigure,
  homeDescription,
  homeTitle,
  howManyDescription,
  howManyTitle,
  promptsDescription,
  promptsInCategories,
  promptsTitle,
  seoCounts,
  worldRecordDescription,
  worldRecordH1,
  worldRecordTitle,
  type SeoCounts,
} from "./seo-counts";
import { INDEX_GATE_MAX_SAME_OPENING_SHARE, isCategoryIndexable, passesIndexGate } from "./seo-index-gate";
import { categoryStatus, groupPageStatus, RESERVED_PROMPT_SLUGS } from "./seo-http";
import { promptsFaqs, worldRecordSections } from "./seo-copy";
import { STATIC_SITEMAP_PATHS } from "./sitemap-paths";

const NOW = new Date("2026-12-08T04:00:00.000Z");

function live(partial: { categoryCount?: number; totalCount?: number; freeCount?: number } = {}) {
  return seoCounts({
    categoryCount: partial.categoryCount ?? 7088,
    totalCount: partial.totalCount ?? 7_265_199,
    freeCount: partial.freeCount ?? 177_200,
    source: "database",
  }, NOW);
}

test("seoCounts floors live totals down and uses en-US grouping", () => {
  const c = live();
  assert.equal(c.cats, "7,000+");
  assert.equal(c.free, "177,000+");
  assert.equal(c.total, "7 million+");
  assert.equal(c.totalTitle, "7 Million+");
  assert.equal(c.exact.cats, "7,088");
  assert.equal(c.exact.free, "177,200");
  assert.equal(c.exact.total, "7,265,199");
  assert.equal(c.floored.cats, 7000);
  assert.equal(c.floored.free, 177_000);
  assert.equal(c.floored.total, 7_000_000);
  assert.equal(c.asOf, "8 December 2026");
  assert.equal(c.ok, true);
  assert.equal(c.exact.total.includes(","), true);
  assert.equal(/[0-9]{1,2},[0-9]{2},[0-9]{3}/.test(c.exact.total), false);
});

test("seoCounts floors just under a million and an exact ten million", () => {
  assert.equal(live({ totalCount: 999_999 }).total, "990,000+");
  assert.equal(live({ totalCount: 10_000_000 }).total, "10 million+");
  assert.equal(live({ totalCount: 10_000_000 }).totalTitle, "10 Million+");
  assert.equal(live({ totalCount: 10_000_000 }).floored.total, 10_000_000);
});

test("seoCounts ignores fallback catalogue totals", () => {
  const c = seoCounts({ categoryCount: 1100, totalCount: 1_127_500, freeCount: 27_500, source: "fallback" }, NOW);
  assert.equal(c.ok, false);
  assert.equal(c.cats, "1,000+");
  assert.equal(c.free, "25,000+");
  assert.equal(c.total, "1 million+");
  assert.equal(c.floored.total, 1_000_000);
});

test("titles and meta stay within length and do not claim a ranking", () => {
  const c = live();
  const strings = [
    homeTitle(c),
    homeDescription(c),
    promptsTitle(c),
    promptsDescription(c),
    worldRecordTitle(c),
    worldRecordH1(c),
    worldRecordDescription(c),
    howManyTitle(c),
    howManyDescription(c),
    collectionsHubTitle(),
    collectionsHubDescription(c),
    categoryTitle("Art"),
    categoryTitle("Stray Dog Complaint"),
    categoryDescription({ name: "Stray Dog Complaint", promptCount: 1025, blurb: "1,025 prompts for stray dog complaint.", cats: c.cats }),
  ];
  for (const text of strings) {
    assert.equal(BANNED_CLAIM.test(text), false, text);
    assert.ok(text.length <= 160, `${text.length} ${text}`);
  }
  for (const title of [homeTitle(c), promptsTitle(c), worldRecordTitle(c), categoryTitle("Stray Dog Complaint")]) {
    assert.ok(title.length <= 62, `${title.length} ${title}`);
  }
  assert.equal(categoryTitle("Stray Dog Complaint"), "Stray Dog Complaint AI Prompts — Free Library | AI Starter Kit");
  assert.match(categoryDescription({ name: "Yoga", promptCount: 1025, blurb: "1,025 prompts for yoga.", cats: c.cats }), /1,025 yoga prompts/);
  assert.doesNotMatch(categoryDescription({ name: "Yoga", promptCount: 1025, blurb: "1,025 prompts for yoga.", cats: c.cats }), /1,025 prompts for yoga/i);
});

test("headlines count complete categories only, and the record body is India Book of Records", () => {
  const c = live({ categoryCount: 10201, totalCount: 10_509_070, freeCount: 255_025 });
  assert.equal(promptsInCategories(c, 10263, { exact: true }), "10,509,070 prompts in 10,201 categories");
  assert.equal(promptsInCategories(c, null, { exact: true }), "10,509,070 prompts in 10,201 categories");
  assert.equal(categoryFigure(c, 10263).value, "10,201");
  assert.equal(categoryFigure(c, 10263).completeNote, "");
  assert.equal(categoryFigure(c, null).value, "10,201");
  const headlines = [
    homeDescription(c, 10263),
    worldRecordDescription(c, 10263),
    howManyDescription(c, 10263),
    promptsInCategories(c, 10263, { ai: true }),
    promptsFaqs(c, 10263)[0].a,
    worldRecordSections(c, 10263)[0].a,
  ];
  for (const text of headlines) {
    assert.doesNotMatch(text, /10,263/);
    assert.doesNotMatch(text, /\d[\d,]* categories \(\d[\d,]* complete\)/);
    assert.doesNotMatch(text, /live prompt/i);
  }
  assert.match(howManyDescription(c, 10263), /10,509,070 prompts in 10,201 categories/);
  assert.match(homeDescription(c, 10263), /10,200\+ categories/);
  assert.match(worldRecordDescription(c, 10263), /10 million\+ AI prompts in 10,200\+ categories/);
  assert.match(promptsFaqs(c, 10263)[0].a, /10,509,070 prompts in 10,201 categories/);
  assert.match(worldRecordSections(c, 10263)[0].a, /10,509,070 prompts in 10,201 categories/);
  assert.match(worldRecordSections(c, 10263)[0].a, /entire library is free to read and copy/);
  assert.doesNotMatch(worldRecordSections(c, 10263)[0].a, /₹/);
  const claim = worldRecordSections(c)[1].a;
  assert.match(claim, /India Book of Records/);
  assert.doesNotMatch(claim, /Limca/);
  assert.match(claim, /attempting the record/i);
  assert.match(claim, /not yet certified/i);
  assert.doesNotMatch(claim, /we hold|record holder/i);
});

test("the attempt wording is one prompts FAQ and the world-record answers, always uncertified", () => {
  const c: SeoCounts = live();
  const faqs = promptsFaqs(c);
  const attempt = faqs.filter((f) => /largest/i.test(f.q) || /largest/i.test(f.a));
  assert.equal(attempt.length, 1);
  assert.match(attempt[0].a, /not yet certified/i);
  assert.match(attempt[0].a, /do not claim it/i);
  for (const section of worldRecordSections(c)) {
    if (/largest/i.test(section.q) || /largest/i.test(section.a)) {
      assert.match(section.a, /not yet certified/i);
    }
  }
});

test("indexing gate is a single threshold", () => {
  assert.equal(INDEX_GATE_MAX_SAME_OPENING_SHARE, 0.5);
  assert.equal(passesIndexGate({ freeCount: 25, sameOpeningShare: 0.5 }), true);
  assert.equal(passesIndexGate({ freeCount: 25, sameOpeningShare: 0.51 }), false);
  assert.equal(passesIndexGate({ freeCount: 25, sameOpeningShare: 0.72 }), false);
  assert.equal(passesIndexGate({ freeCount: 19, sameOpeningShare: 0 }), false);
  assert.equal(passesIndexGate({ freeCount: 25, sameOpeningShare: Number.NaN }), false);
  assert.equal(isCategoryIndexable(25, null), true);
  assert.equal(isCategoryIndexable(10, null), false);
  assert.equal(isCategoryIndexable(25, 0.97), false);
});

test("unknown and non-lowercase categories are 404s", () => {
  assert.equal(categoryStatus("shoe-repair", true), 200);
  assert.equal(categoryStatus("shoe-repair", false), 404);
  assert.equal(categoryStatus("Shoe-Repair", true), 404);
  assert.equal(categoryStatus("zzzz-not-real", false), 404);
  assert.equal(categoryStatus("groups", true), 404);
  assert.equal(groupPageStatus(false, 1, 3), 404);
  assert.equal(groupPageStatus(true, 2, 1), 404);
  assert.equal(groupPageStatus(true, 1, 4), 200);
  for (const slug of ["groups", "collections", "search", "how-many-ai-prompts"]) {
    assert.ok(RESERVED_PROMPT_SLUGS.includes(slug as typeof RESERVED_PROMPT_SLUGS[number]));
  }
  assert.equal(existsSync(new URL("../app/prompts/loading.tsx", import.meta.url)), false);
  assert.equal(existsSync(new URL("../app/prompts/[category]/loading.tsx", import.meta.url)), false);
});

test("public copy does not sell a 25-prompt cap or a pack", () => {
  const c = live();
  const strings = [
    homeDescription(c),
    promptsDescription(c),
    categoryDescription({ name: "Yoga", promptCount: 1025, blurb: "1,025 prompts for yoga.", cats: c.cats }),
    ...promptsFaqs(c).map((f) => `${f.q} ${f.a}`),
    ...worldRecordSections(c).map((s) => s.a),
  ];
  for (const text of strings) {
    assert.doesNotMatch(text, /₹999|25 free|1,000-prompt pack/i, text);
  }
  assert.match(promptsFaqs(c)[2].a, /entire library is free/i);
});

test("sitemap file 0 keeps collections and drops the noindex search page", () => {
  const paths: readonly string[] = STATIC_SITEMAP_PATHS;
  assert.equal(paths.includes("/search"), false);
  assert.equal(paths.includes("/collections"), true);
  assert.equal(paths.includes("/prompts/how-many-ai-prompts"), true);
  assert.equal(paths.includes("/largest-ai-prompt-library"), true);
  assert.equal(paths.includes("/press"), true);
});
