// Reversible category hide (Mission 10.5M). A hidden category keeps all
// its rows; only public reads exclude it. Clearing hidden_at restores it.

export type HiddenCategoryStats = {
  categories: number;
  prompts: number;
  free: number;
};

export const NO_HIDDEN: HiddenCategoryStats = { categories: 0, prompts: 0, free: 0 };

export function isHiddenCategory(row: { hiddenAt?: unknown; hidden_at?: unknown } | null | undefined): boolean {
  if (!row) return false;
  return row.hiddenAt != null || row.hidden_at != null;
}

/**
 * Public totals exclude hidden categories; the library total keeps them,
 * so the headline never silently shrinks when a batch is hidden.
 */
export function visibleStats(total: number, _free: number, hidden: HiddenCategoryStats) {
  const totalCount = Math.max(0, total - hidden.prompts);
  return {
    totalCount,
    // All-free (founder decision 21 Dec 2026): every visible prompt is
    // free, so freeCount is the visible total, not the old 25/category
    // subset stored in prompt_stats. Hidden prompts stay excluded.
    freeCount: totalCount,
    libraryTotalCount: total,
    hiddenCategoryCount: hidden.categories,
    hiddenPromptCount: hidden.prompts,
  };
}
