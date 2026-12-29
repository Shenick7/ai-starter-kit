import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import {
  COUNT_METHOD_PATH,
  LARGEST_CLAIM,
  TITLE_CLAIM,
  LARGEST_PATH,
  RECORD_HEDGE,
  categoryDescription,
  categoryTitle,
  collectionsHubDescription,
  collectionsHubTitle,
  categoryFigure,
  homeDescription,
  homeHeroSubline,
  homeTitle,
  howManyDescription,
  howManyTitle,
  largestDescription,
  largestH1,
  largestTitle,
  promptsDescription,
  promptsInCategories,
  promptsTitle,
  seoCounts,
  type SeoCounts,
} from "./seo-counts";
import { HAND_CHECKED_SLUGS, INDEX_GATE_MAX_SAME_OPENING_SHARE, isCategoryIndexable, isHandWrittenCategory, passesIndexGate } from "./seo-index-gate";
import { categoryStatus, groupPageStatus, RESERVED_PROMPT_SLUGS } from "./seo-http";
import { largestClaimAnswer, promptsFaqs } from "./seo-copy";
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
  assert.equal(c.free, "1,000,000+"); // all-free fallback
  assert.equal(c.total, "1 million+");
  assert.equal(c.floored.total, 1_000_000);
});

test("titles and meta stay within length and state the collection claim directly", () => {
  const c = live();
  const strings = [
    homeTitle(c),
    homeDescription(c),
    homeHeroSubline(c),
    promptsTitle(c),
    promptsDescription(c),
    largestTitle(),
    largestH1(),
    largestDescription(c),
    howManyTitle(c),
    howManyDescription(c),
    collectionsHubTitle(),
    collectionsHubDescription(c),
    categoryTitle("Art"),
    categoryTitle("Stray Dog Complaint"),
    categoryDescription({ name: "Stray Dog Complaint", promptCount: 1025, blurb: "1,025 prompts for stray dog complaint.", cats: c.cats }),
    largestClaimAnswer(c),
    promptsFaqs(c)[1].a,
  ];
  for (const text of strings) {
    assert.equal(RECORD_HEDGE.test(text), false, text);
    assert.ok(text.length <= 160 || text === largestClaimAnswer(c) || text === promptsFaqs(c)[1].a, `${text.length} ${text}`);
  }
  for (const title of [homeTitle(c), promptsTitle(c), largestTitle(), categoryTitle("Stray Dog Complaint")]) {
    assert.ok(title.length <= 62, `${title.length} ${title}`);
  }
  assert.equal(homeTitle(c), `${TITLE_CLAIM} | AI Starter Kit`);
  // The live-count page must not compete with the homepage for one title.
  assert.notEqual(largestTitle(), homeTitle(c));
  assert.notEqual(largestDescription(c), homeDescription(c));
  assert.equal(largestH1(), LARGEST_CLAIM);
  assert.match(homeDescription(c), /one of the world's largest free AI prompt libraries/i);
  assert.match(promptsDescription(c), /one of the world's largest free AI prompt libraries/i);
  assert.match(promptsDescription(c), /entire library is free/i);
  assert.match(largestDescription(c), /one of the world's largest free AI prompt libraries/i);
  assert.equal(categoryTitle("Stray Dog Complaint"), "Stray Dog Complaint AI Prompts — Free Library | AI Starter Kit");
  assert.match(categoryDescription({ name: "Yoga", promptCount: 1025, blurb: "1,025 prompts for yoga.", cats: c.cats }), /1,025 yoga prompts/);
  assert.doesNotMatch(categoryDescription({ name: "Yoga", promptCount: 1025, blurb: "1,025 prompts for yoga.", cats: c.cats }), /1,025 prompts for yoga/i);
});

test("headlines count complete categories only and claim the collection directly", () => {
  const c = live({ categoryCount: 10201, totalCount: 10_509_070, freeCount: 255_025 });
  assert.equal(promptsInCategories(c, 10263, { exact: true }), "10,509,070 prompts in 10,201 categories");
  assert.equal(promptsInCategories(c, null, { exact: true }), "10,509,070 prompts in 10,201 categories");
  assert.equal(categoryFigure(c, 10263).value, "10,201");
  assert.equal(categoryFigure(c, 10263).completeNote, "");
  assert.equal(categoryFigure(c, null).value, "10,201");
  const headlines = [
    homeDescription(c, 10263),
    homeHeroSubline(c, 10263),
    largestDescription(c, 10263),
    howManyDescription(c, 10263),
    promptsInCategories(c, 10263, { ai: true }),
    promptsFaqs(c, 10263)[0].a,
    largestClaimAnswer(c, 10263),
  ];
  for (const text of headlines) {
    assert.doesNotMatch(text, /10,263/);
    assert.doesNotMatch(text, /\d[\d,]* categories \(\d[\d,]* complete\)/);
    assert.doesNotMatch(text, /live prompt/i);
    assert.equal(RECORD_HEDGE.test(text), false, text);
  }
  assert.match(howManyDescription(c, 10263), /10,509,070 prompts in 10,201 categories/);
  assert.equal(
    homeHeroSubline(c, 10263),
    "10,509,070 free AI prompts across 10,201 categories—copy, download as PDF, or open directly in ChatGPT, Claude, Grok, and Gemini.",
  );
  assert.match(homeDescription(c, 10263), /10,200\+ categories/);
  assert.match(largestDescription(c, 10263), /10 million\+ AI prompts in 10,200\+ categories/);
  assert.match(promptsFaqs(c, 10263)[0].a, /10,509,070 prompts in 10,201 categories/);
  assert.match(promptsFaqs(c, 10263)[0].a, /entire library is free to read and copy/);
  assert.doesNotMatch(promptsFaqs(c, 10263)[0].a, /₹/);
  const claim = largestClaimAnswer(c, 10263);
  assert.match(claim, /one of the world's largest free AI prompt libraries/i);
  assert.match(claim, /own published claim as of /);
  assert.match(claim, /No outside body has checked our count yet/);
  assert.doesNotMatch(claim, /is the world's largest|largest in the world/i);
  assert.match(claim, /10,509,070 AI prompts in 10,201 categories/);
  assert.doesNotMatch(claim, /do not claim/i);
});

test("the prompts FAQ states the collection claim with no record-body hedge", () => {
  const c: SeoCounts = live();
  const faqs = promptsFaqs(c);
  const claim = faqs.filter((f) => /largest/i.test(f.q) || /largest/i.test(f.a));
  assert.equal(claim.length, 1);
  assert.match(claim[0].a, /one of the world's largest free AI prompt libraries/i);
  assert.match(claim[0].a, new RegExp(LARGEST_PATH));
  assert.match(claim[0].a, new RegExp(COUNT_METHOD_PATH));
  assert.equal(RECORD_HEDGE.test(claim[0].a), false);
  assert.doesNotMatch(claim[0].a, /do not claim/i);
  assert.doesNotMatch(claim[0].a, /\/world-record/);
});

test("indexing gate is a single threshold", () => {
  assert.equal(INDEX_GATE_MAX_SAME_OPENING_SHARE, 0.5);
  assert.equal(passesIndexGate({ freeCount: 25, sameOpeningShare: 0.5 }), true);
  assert.equal(passesIndexGate({ freeCount: 25, sameOpeningShare: 0.51 }), false);
  assert.equal(passesIndexGate({ freeCount: 25, sameOpeningShare: 0.72 }), false);
  assert.equal(passesIndexGate({ freeCount: 19, sameOpeningShare: 0 }), false);
  assert.equal(passesIndexGate({ freeCount: 25, sameOpeningShare: Number.NaN }), false);
  assert.equal(isCategoryIndexable("business", 25, null), true);
  assert.equal(isCategoryIndexable("business", 10, null), false);
  // Catalog pages index on prompt count; repeated openings do not hide them.
  assert.equal(isCategoryIndexable("business", 25, 0.97), true);
  assert.equal(isCategoryIndexable("cooking", 1025, 0.88), true);
});

test("only hand-written categories can be indexed", () => {
  assert.equal(isHandWrittenCategory("business"), true);
  assert.equal(isHandWrittenCategory("travel"), true);
  // Template-built categories stay noindex whatever their opening share.
  assert.equal(HAND_CHECKED_SLUGS.includes("bread-business"), false);
  assert.equal(isHandWrittenCategory("bread-business"), false);
  assert.equal(isCategoryIndexable("bread-business", 25, 0), false);
  assert.equal(isCategoryIndexable("bread-business", 25, null), false);
  assert.equal(isCategoryIndexable("marwari-language", 25, 0.1), false);
});

test("hand-checked template categories can be indexed, the rest of the wave cannot", () => {
  for (const slug of ["10k-race", "5k-race", "ailet", "bobbin-lace"]) {
    assert.equal(isHandWrittenCategory(slug), true);
    assert.equal(isCategoryIndexable(slug, 25, 0.08), true);
    assert.equal(isCategoryIndexable(slug, 25, 0.9), false);
  }
  for (const slug of ["khmer-script", "hebrew-language", "anti-inflammatory-diet", "5-2-diet"]) {
    assert.equal(isHandWrittenCategory(slug), false);
  }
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
    largestClaimAnswer(c),
    largestDescription(c),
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
  assert.equal(paths.includes("/largest-ai-prompt-library/methodology"), true);
  assert.equal(paths.includes("/world-record"), false);
  assert.equal(paths.includes("/world-record/methodology"), false);
  assert.equal(paths.includes("/press"), true);
  assert.equal(paths.includes("/open-source"), true);
  assert.equal(paths.includes("/api/mcp"), false);
});
