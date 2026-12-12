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
 * A hand-written page also has to pass the opening check: at least
 * INDEX_GATE_MIN_FREE free prompts, and the share of those prompts that open
 * with the same four words as another free prompt in the category at most
 * INDEX_GATE_MAX_SAME_OPENING_SHARE (docs/indexing-gate.md).
 *
 * To let a template-built category back into Google, read its prompts first,
 * fix any that read badly, then add its slug to HAND_CHECKED_SLUGS.
 */
export const INDEX_GATE_MAX_SAME_OPENING_SHARE = 0.5;
export const INDEX_GATE_MIN_FREE = 20;

/**
 * Template-built categories that a person has read and fixed. Shenick approved
 * these four on 12 Dec 2026 after a read of Muse's first rewrite wave; the
 * other 17 rewritten categories stay noindex.
 */
export const HAND_CHECKED_SLUGS: readonly string[] = ["10k-race", "5k-race", "ailet", "bobbin-lace"];

const INDEXABLE_SLUGS: ReadonlySet<string> = new Set([
  ...PROMPT_CATEGORIES.map((c) => c.slug),
  ...HAND_CHECKED_SLUGS,
]);

/** True for a category whose prompts were written or checked by a person. */
export function isHandWrittenCategory(slug: string): boolean {
  return INDEXABLE_SLUGS.has(slug);
}

export function indexableSlugCount(): number {
  return INDEXABLE_SLUGS.size;
}

export function passesIndexGate(input: { freeCount: number; sameOpeningShare: number }): boolean {
  if (!Number.isFinite(input.freeCount) || !Number.isFinite(input.sameOpeningShare)) return false;
  if (input.freeCount < INDEX_GATE_MIN_FREE) return false;
  if (input.sameOpeningShare < 0 || input.sameOpeningShare > 1) return false;
  return input.sameOpeningShare <= INDEX_GATE_MAX_SAME_OPENING_SHARE;
}

/**
 * A template-built category is never indexable. For a hand-written one, a
 * null share means the opening check could not be run: leave the page
 * indexable rather than hiding it on a query failure. A measured share still
 * goes through passesIndexGate.
 */
export function isCategoryIndexable(slug: string, freeCount: number, sameOpeningShare: number | null): boolean {
  if (!isHandWrittenCategory(slug)) return false;
  if (sameOpeningShare == null) return freeCount >= INDEX_GATE_MIN_FREE;
  return passesIndexGate({ freeCount, sameOpeningShare });
}
