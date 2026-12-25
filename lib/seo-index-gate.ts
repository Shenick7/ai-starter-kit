import { PROMPT_CATEGORIES } from "./prompt-categories";

/**
 * Indexing gate for category pages.
 *
 * Only hand-written categories may be indexed. These are the categories whose
 * prompts are written in lib/prompts.ts and lib/prompts-data/ (listed in
 * data/prompt-categories.json), plus any slug in HAND_CHECKED_SLUGS below.
 * The thousands of template-built categories in the database are kept live
 * and linked, but are noindex,follow and left out of the sitemap, so Google
 * does not treat the site as mass-produced pages (its "scaled content abuse"
 * spam policy can demote a whole site).
 *
 * Catalog categories (the hand-written files) stay indexable when they have
 * at least INDEX_GATE_MIN_PROMPTS prompts. The first-25 same-opening check
 * was built for 25-prompt template libraries. On a 1,025-prompt hand-written
 * set it treats shared instructional verbs ("Show me how to", "Help me plan")
 * as duplicates and, on 25 Dec 2026, left 101 of 192 catalog pages noindex
 * and out of the sitemap — including cooking, career, aadhaar, diwali and
 * gst. Those pages are the site's own writing, so the opening check no
 * longer hides them.
 *
 * Hand-checked template categories still have to pass the opening check:
 * at least INDEX_GATE_MIN_PROMPTS prompts, and the share of the first-25
 * sample (by sort_key) that open with the same four words as another prompt
 * in that sample at most INDEX_GATE_MAX_SAME_OPENING_SHARE.
 *
 * To let a template-built category back into Google, read its prompts first,
 * fix any that read badly, then add its slug to HAND_CHECKED_SLUGS.
 */
export const INDEX_GATE_MAX_SAME_OPENING_SHARE = 0.5;
export const INDEX_GATE_MIN_PROMPTS = 20;
/** @deprecated All-free: use INDEX_GATE_MIN_PROMPTS. Kept for callers/tests. */
export const INDEX_GATE_MIN_FREE = INDEX_GATE_MIN_PROMPTS;

/**
 * Template-built categories that a person has read and fixed. Shenick approved
 * these four on 12 Dec 2026 after a read of Muse's first rewrite wave; the
 * other 17 rewritten categories stay noindex.
 */
export const HAND_CHECKED_SLUGS: readonly string[] = ["10k-race", "5k-race", "ailet", "bobbin-lace"];

const CATALOG_SLUGS: ReadonlySet<string> = new Set(PROMPT_CATEGORIES.map((c) => c.slug));
const HAND_CHECKED_SET: ReadonlySet<string> = new Set(HAND_CHECKED_SLUGS);
const INDEXABLE_SLUGS: ReadonlySet<string> = new Set([
  ...CATALOG_SLUGS,
  ...HAND_CHECKED_SLUGS,
]);

/** True for a catalog category whose prompts live in the hand-written files. */
export function isCatalogCategory(slug: string): boolean {
  return CATALOG_SLUGS.has(slug);
}

/** True for a category whose prompts were written or checked by a person. */
export function isHandWrittenCategory(slug: string): boolean {
  return INDEXABLE_SLUGS.has(slug);
}

/** Opening-share still applies to hand-checked template categories only. */
export function needsOpeningShareCheck(slug: string): boolean {
  return HAND_CHECKED_SET.has(slug);
}

/** Every hand-written (indexable) slug. Only these can reach the sitemap. */
export function handWrittenCategorySlugs(): string[] {
  return [...INDEXABLE_SLUGS];
}

export function indexableSlugCount(): number {
  return INDEXABLE_SLUGS.size;
}

export function passesIndexGate(input: { freeCount: number; sameOpeningShare: number }): boolean {
  // freeCount is the all-free prompt count (kept name for callers).
  if (!Number.isFinite(input.freeCount) || !Number.isFinite(input.sameOpeningShare)) return false;
  if (input.freeCount < INDEX_GATE_MIN_PROMPTS) return false;
  if (input.sameOpeningShare < 0 || input.sameOpeningShare > 1) return false;
  return input.sameOpeningShare <= INDEX_GATE_MAX_SAME_OPENING_SHARE;
}

/**
 * A template-built category is never indexable unless it is hand-checked.
 * Catalog pages need only the prompt-count floor. For a hand-checked page, a
 * null share means the opening check could not be run: leave the page
 * indexable rather than hiding it on a query failure. A measured share still
 * goes through passesIndexGate.
 */
export function isCategoryIndexable(slug: string, freeCount: number, sameOpeningShare: number | null): boolean {
  if (isCatalogCategory(slug)) return Number.isFinite(freeCount) && freeCount >= INDEX_GATE_MIN_PROMPTS;
  if (!HAND_CHECKED_SET.has(slug)) return false;
  if (sameOpeningShare == null) return Number.isFinite(freeCount) && freeCount >= INDEX_GATE_MIN_PROMPTS;
  return passesIndexGate({ freeCount, sameOpeningShare });
}
