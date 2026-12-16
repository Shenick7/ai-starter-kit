import { searchQueryForDb } from "./search-query";
// Free prompts used when Postgres has no prompt rows yet. This file is the
// current library (25 free prompts per category) and must not be imported
// from a Client Component. Paid prompt text is not in this file.

import raw from "../data/prompts-public.json";
import type { Prompt } from "./prompt-types";
import { PROMPT_CATEGORIES, FREE_PROMPTS_PER_CATEGORY } from "./prompt-categories";
import { decodeCursor, encodeCursor } from "./prompt-cursor";
import { PROMPT_PAGE_SIZE, type PromptPage } from "./prompt-db";
import { categoryPageOffset } from "./prompt-paging";

type FallbackFile = {
  totalCount: number;
  freeCount: number;
  previewTitles: Record<string, string[]>;
  free: Prompt[];
};

const data = raw as FallbackFile;
const categoryOrder = new Map(PROMPT_CATEGORIES.map((c, i) => [c.slug, i]));

function sortKey(id: string): number {
  const n = Number(id.split("-").pop());
  return Number.isFinite(n) ? n : 0;
}

const freePrompts: Prompt[] = [...data.free].sort((a, b) => {
  const byCategory = (categoryOrder.get(a.category) ?? 999) - (categoryOrder.get(b.category) ?? 999);
  if (byCategory) return byCategory;
  return sortKey(a.id) - sortKey(b.id) || a.id.localeCompare(b.id);
});

export function fallbackStats(): { total: number; free: number; perCategory: number } {
  return {
    total: data.totalCount,
    free: data.freeCount,
    perCategory: FREE_PROMPTS_PER_CATEGORY,
  };
}

export function fallbackPreviewTitles(category: string, n = 5): string[] {
  return (data.previewTitles[category] || []).slice(0, n);
}

function pageOf(items: Prompt[], page: number | null, limit: number): PromptPage {
  const safe = page != null && Number.isInteger(page) && page > 0 ? page : 1;
  const start = categoryPageOffset(safe, limit);
  const prompts = items.slice(start, start + limit);
  const hasNext = start + limit < items.length;
  return {
    prompts,
    nextCursor: hasNext ? String(safe + 1) : null,
    hasPrev: start > 0 && prompts.length > 0,
    prevCursor: safe > 2 ? String(safe - 1) : null,
    page: safe,
  };
}

export function fallbackCategoryPrompts(category: string): Prompt[] {
  return freePrompts.filter((p) => p.category === category);
}

export function fallbackCategoryPage(category: string, page: number | null = 1, limit = PROMPT_PAGE_SIZE): PromptPage {
  return pageOf(fallbackCategoryPrompts(category), page, limit);
}

function cursorPage(items: Prompt[], cursor: string | null, limit: number): PromptPage {
  const decoded = decodeCursor(cursor);
  let start = 0;
  if (decoded?.p) {
    const at = items.findIndex((p) => p.id === decoded.p);
    start = at >= 0 ? at + 1 : 0;
  }
  const prompts = items.slice(start, start + limit);
  const hasNext = start + limit < items.length;
  const nextCursor = hasNext ? encodeCursor({ p: prompts[prompts.length - 1].id }) : null;
  const hasPrev = start > 0;
  let prevCursor: string | null = null;
  if (hasPrev) {
    const prevStart = Math.max(0, start - limit);
    prevCursor = prevStart === 0 ? null : encodeCursor({ p: items[prevStart - 1].id });
  }
  return { prompts, nextCursor, hasPrev, prevCursor };
}

export function fallbackSearchPage(query: string, cursor: string | null, limit = PROMPT_PAGE_SIZE): PromptPage {
  const n = searchQueryForDb(query).toLowerCase();
  if (n.length < 2) return { prompts: [], nextCursor: null, hasPrev: false, prevCursor: null };
  const items = freePrompts.filter((p) => {
    if (p.title.toLowerCase().includes(n) || p.text.toLowerCase().includes(n)) return true;
    const category = PROMPT_CATEGORIES.find((c) => c.slug === p.category);
    return category ? category.label.toLowerCase().includes(n) || category.slug.includes(n) : false;
  });
  return cursorPage(items, cursor, limit);
}

/** The free prompts of the hand-written categories, in category order. */
export function handWrittenFreePrompts(): readonly Prompt[] {
  return freePrompts;
}

const FULL_PACK = 1025;

/** A hand-written category that ships only its free prompts, with no paid preview pack. */
export function fallbackIsFreeOnly(category: string): boolean {
  const free = freePrompts.filter((p) => p.category === category).length;
  const paidPreview = (data.previewTitles[category] || []).length > 0;
  return free > 0 && !paidPreview;
}

/** Prompts the public card should claim: the free set for a short category, otherwise a full pack. */
export function fallbackListedCount(category: string): number {
  if (fallbackIsFreeOnly(category)) return freePrompts.filter((p) => p.category === category).length;
  return FULL_PACK;
}
