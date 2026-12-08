/**
 * Indexing gate for template-heavy category pages.
 *
 * A page stays indexable when BOTH hold:
 * - at least INDEX_GATE_MIN_FREE free prompts, and
 * - the share of those prompts that open with the same four words as another
 *   free prompt in the category is at most INDEX_GATE_MAX_SAME_OPENING_SHARE.
 *
 * The share is the moderate threshold from docs/indexing-gate.md (at most 50%).
 * Change INDEX_GATE_MAX_SAME_OPENING_SHARE to widen or tighten the gate.
 * Pages that fail are noindex,follow and left out of the sitemap. They stay
 * linked from group hubs.
 */
export const INDEX_GATE_MAX_SAME_OPENING_SHARE = 0.5;
export const INDEX_GATE_MIN_FREE = 20;

export function passesIndexGate(input: { freeCount: number; sameOpeningShare: number }): boolean {
  if (!Number.isFinite(input.freeCount) || !Number.isFinite(input.sameOpeningShare)) return false;
  if (input.freeCount < INDEX_GATE_MIN_FREE) return false;
  if (input.sameOpeningShare < 0 || input.sameOpeningShare > 1) return false;
  return input.sameOpeningShare <= INDEX_GATE_MAX_SAME_OPENING_SHARE;
}

/**
 * Null share means the opening check could not be run. Leave the page
 * indexable rather than hiding the whole library on a query failure.
 * A measured share still goes through passesIndexGate.
 */
export function isCategoryIndexable(freeCount: number, sameOpeningShare: number | null): boolean {
  if (sameOpeningShare == null) return freeCount >= INDEX_GATE_MIN_FREE;
  return passesIndexGate({ freeCount, sameOpeningShare });
}
