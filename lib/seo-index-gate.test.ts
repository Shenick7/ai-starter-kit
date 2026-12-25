// Regression tests for the category indexing gate (lib/seo-index-gate.ts).
// The gate is intentional scaled-content protection: template-built
// categories stay noindex,follow and out of the sitemap. Catalog
// categories index on prompt count. Hand-checked template categories
// also have to pass the same-opening-share check.
// Run with: npx tsx --test lib/seo-index-gate.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  HAND_CHECKED_SLUGS,
  handWrittenCategorySlugs,
  INDEX_GATE_MAX_SAME_OPENING_SHARE,
  INDEX_GATE_MIN_FREE,
  isCatalogCategory,
  isCategoryIndexable,
  isHandWrittenCategory,
  needsOpeningShareCheck,
  passesIndexGate,
} from "./seo-index-gate";

// A complete template-built category that nobody has hand-checked. It earns
// search clicks today, which is exactly why the gate must not bend for it.
const UNCHECKED_COMPLETE_SLUG = "tatkal-booking";

test("gate constants stay at the reviewed thresholds", () => {
  assert.equal(INDEX_GATE_MIN_FREE, 20);
  assert.equal(INDEX_GATE_MAX_SAME_OPENING_SHARE, 0.5);
});

test("unchecked complete category stays noindex however good its numbers look", () => {
  assert.equal(isHandWrittenCategory(UNCHECKED_COMPLETE_SLUG), false);
  assert.equal(isCategoryIndexable(UNCHECKED_COMPLETE_SLUG, 25, 0), false);
  assert.equal(isCategoryIndexable(UNCHECKED_COMPLETE_SLUG, 25, 0.5), false);
  assert.equal(isCategoryIndexable(UNCHECKED_COMPLETE_SLUG, 25, null), false);
});

test("hand-checked slug passes at exactly 20 free rows and 0.50 share", () => {
  for (const slug of HAND_CHECKED_SLUGS) {
    assert.equal(isHandWrittenCategory(slug), true, slug);
    assert.equal(isCategoryIndexable(slug, 20, 0.5), true, slug);
  }
});

test("hand-checked slug fails at 0.51 share and below 20 free rows", () => {
  const slug = HAND_CHECKED_SLUGS[0];
  assert.equal(isCategoryIndexable(slug, 20, 0.51), false);
  assert.equal(isCategoryIndexable(slug, 19, 0), false);
  assert.equal(passesIndexGate({ freeCount: 25, sameOpeningShare: 0.51 }), false);
  assert.equal(passesIndexGate({ freeCount: 19, sameOpeningShare: 0 }), false);
});

test("null share fails open only for hand-checked slugs with enough free rows", () => {
  // Documented behaviour: a failed opening-share query must not hide a
  // hand-checked page, but it never promotes an unchecked category.
  const slug = HAND_CHECKED_SLUGS[0];
  assert.equal(isCategoryIndexable(slug, 20, null), true);
  assert.equal(isCategoryIndexable(slug, 19, null), false);
  assert.equal(isCategoryIndexable(UNCHECKED_COMPLETE_SLUG, 25, null), false);
  // All-free counts do not promote an unchecked category either.
  assert.equal(isCategoryIndexable(UNCHECKED_COMPLETE_SLUG, 1025, 0), false);
});

test("catalog categories stay indexable even when openings repeat", () => {
  assert.equal(isCatalogCategory("cooking"), true);
  assert.equal(needsOpeningShareCheck("cooking"), false);
  assert.equal(isCategoryIndexable("cooking", 1025, 0.88), true);
  assert.equal(isCategoryIndexable("cooking", 19, 0.1), false);
  assert.equal(isCategoryIndexable("aadhaar", 1025, 0.72), true);
  assert.equal(needsOpeningShareCheck(HAND_CHECKED_SLUGS[0]), true);
  assert.equal(isCatalogCategory(HAND_CHECKED_SLUGS[0]), false);
});

test("invalid gate inputs never pass", () => {
  assert.equal(passesIndexGate({ freeCount: Number.NaN, sameOpeningShare: 0 }), false);
  assert.equal(passesIndexGate({ freeCount: 25, sameOpeningShare: Number.NaN }), false);
  assert.equal(passesIndexGate({ freeCount: 25, sameOpeningShare: -0.1 }), false);
  assert.equal(passesIndexGate({ freeCount: 25, sameOpeningShare: 1.1 }), false);
});

test("pagination stays noindex: metadata only indexes page 1", () => {
  const source = readFileSync(
    fileURLToPath(new URL("../components/CategoryPrompts.tsx", import.meta.url)),
    "utf8",
  );
  assert.match(source, /const indexable = page === 1 && isCategoryIndexable\(/);
  assert.match(source, /robots: indexable \? undefined : \{ index: false, follow: true \}/);
});

test("sitemap uses the same hand-written policy as page metadata", () => {
  const source = readFileSync(
    fileURLToPath(new URL("./sitemap-data.ts", import.meta.url)),
    "utf8",
  );
  assert.match(source, /isHandWrittenCategory\(row\.slug\)/);
  assert.match(source, /getNoindexCategorySlugs\(\)/);
});

// 23 Dec 2026: after the all-free change the opening sample dropped its
// is_free condition, so prompts_category_sort_idx could no longer return
// rows in sort_key order and the sitemap gate sorted every category's
// ~1,025 rows (40s timeout). Both gate queries must read the first 25
// through the two index ranges.
test("the opening sample reads the first 25 rows through the category index", () => {
  const src = readFileSync(fileURLToPath(new URL("./seo-queries.ts", import.meta.url)), "utf8");
  const helper = src.slice(src.indexOf("export function first25Bodies"), src.indexOf("export type SeoCategoryCard"));
  assert.match(helper, /p\.is_free and not p\.retired\s+order by p\.sort_key, p\.id limit 25/);
  assert.match(helper, /not p\.is_free and not p\.retired\s+order by p\.sort_key, p\.id limit 25/);
  assert.match(helper, /order by sort_key, id limit 25/);
  assert.match(src, /first25Bodies\("c\.slug"\)/);
  assert.match(src, /first25Bodies\("\$1"\)/);
  // No sample query sorts a whole category any more.
  assert.doesNotMatch(src, /where p\.category = (c\.slug|\$\{slug\}) and not p\.retired\s+order by/);
});

// 24 Dec 2026: the gate sampled all ~10,200 complete categories (38.1s,
// 40s cap) though the sitemap keeps hand-written slugs only. Catalog
// pages now index on prompt count, so the opening sample is the
// hand-checked slugs alone, bound as one text[] parameter.
test("the sitemap gate samples hand-checked categories only", () => {
  const src = readFileSync(fileURLToPath(new URL("./seo-queries.ts", import.meta.url)), "utf8");
  const fn = src.slice(src.indexOf("export async function listNoindexCategorySlugs"), src.indexOf("async function loadNoindexCategorySlugs"));
  assert.match(fn, /slugs: readonly string\[\] = HAND_CHECKED_SLUGS/);
  assert.match(fn, /and c\.slug = any\(\$1::text\[\]\)/);
  assert.match(fn, /\[checked as string\[\]\]\)/);
  const all = handWrittenCategorySlugs();
  assert.ok(all.length > 0 && all.length < 1000);
  for (const slug of all) assert.equal(isHandWrittenCategory(slug), true);
  for (const slug of HAND_CHECKED_SLUGS) assert.ok(all.includes(slug));
});

test("a failed sitemap gate is not kept in the data cache", () => {
  const src = readFileSync(fileURLToPath(new URL("./sitemap-data.ts", import.meta.url)), "utf8");
  const gated = src.slice(src.indexOf("async function gatedCategoryRows"), src.indexOf("const cachedGatedCategoryRows"));
  assert.doesNotMatch(gated, /catch/);
  assert.match(src, /unstable_cache\(gatedCategoryRows/);
});
