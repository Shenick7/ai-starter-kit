import "server-only";
import { unstable_cache } from "next/cache";
import { hasDb, sql as db } from "./db";
import { isConnectionFailure, isStatementTimeout, isUndefinedColumn } from "./db-errors";
import { DbUnavailableError } from "./db-unavailable";
import { listCategoryPage, listChildCategories, listGroups, listPublicCategories, previewSamples as dbPreviewSamples, previewTitles as dbPreviewTitles, readCategory, readPromptStats, readStoredCategoryPreview, countCategoriesWithLivePrompts, countRetiredPrompts, searchCategories, searchPromptPage, searchPasses, searchHasSupplements, mergePromptPages, exactLexemeTsquery, finishWithAlternate, FTS_FENCE_TIMEOUT_MS, clampStatementTimeout, commonSearchElems, SEARCH_WORK_MEM, formatSearchTiming, countChildCategories, countCompleteChildCategories, isCompleteCategory, readHiddenCategoryStats, type DbCategory, type DbGroup, type PromptPage } from "./prompt-db";
import { previewSamplesFor } from "./pack-previews";
import { fallbackCategoryPage, fallbackCategoryPrompts, fallbackIsFreeOnly, fallbackListedCount, fallbackPreviewTitles, fallbackSearchPage, fallbackStats } from "./prompt-fallback";
import { categoryQueryMatch } from "./search-best";
import { searchQueryForDb } from "./search-query";
import { withTimeoutRetry } from "./search-resilience";
import { PROMPT_CATEGORIES } from "./prompt-categories";
import type { Prompt } from "./prompt-types";
import { groupForSlug, PROMPT_GROUPS } from "./prompt-groups";
import { NO_HIDDEN, visibleStats } from "./category-hide";

export type { PromptPage } from "./prompt-db";
export { PROMPT_PAGE_SIZE } from "./prompt-db";

export type PromptStats = {
  /** Publicly accessible prompts (hidden categories excluded). */
  totalCount: number;
  freeCount: number;
  /** Complete visible categories. */
  categoryCount: number;
  /** Complete categories currently hidden (reversible, Mission 10.5M). */
  hiddenCategoryCount: number;
  hiddenPromptCount: number;
  /** Total including hidden, so the library headline never silently shrinks. */
  libraryTotalCount: number;
  /** Child categories whose cached prompt_count is at least 1. Null when that cache cannot be read. */
  liveCategoryCount: number | null;
  source: "database" | "fallback";
  updatedAt: Date | null;
};

async function schema(): Promise<{ ok: boolean; trigram: boolean }> {
  if (!hasDb()) return { ok: false, trigram: false };
  try {
    const rows = await db()`select 1 as ok from pg_extension where extname = 'pg_trgm'`;
    return { ok: true, trigram: rows.length > 0 };
  } catch (e) {
    console.error("prompt schema", e);
    throw new DbUnavailableError("prompt schema read failed");
  }
}

let statsMemo: { at: number; value: PromptStats } | null = null;

async function databaseIsLoaded(): Promise<{ loaded: boolean; trigram: boolean }> {
  const ready = await schema();
  if (!ready.ok) return { loaded: false, trigram: false };
  try {
    const stats = await readPromptStats(db());
    if (stats && stats.total > 0) return { loaded: true, trigram: ready.trigram };
    const [row] = await db()`select id from prompts limit 1`;
    if (!row) return { loaded: false, trigram: ready.trigram };
    return { loaded: true, trigram: ready.trigram };
  } catch (e) {
    console.error("prompt stats", e);
    throw new DbUnavailableError("prompt stats read failed");
  }
}

export async function getPromptStats(): Promise<PromptStats> {
  if (statsMemo && Date.now() - statsMemo.at < 60_000) return statsMemo.value;
  const dbState = await databaseIsLoaded();
  const fallback = fallbackStats();
  let value: PromptStats;
  if (!dbState.loaded) {
    if (hasDb()) throw new DbUnavailableError("prompt library is not readable");
    value = { totalCount: fallback.total, freeCount: fallback.total, categoryCount: PROMPT_CATEGORIES.length, hiddenCategoryCount: 0, hiddenPromptCount: 0, libraryTotalCount: fallback.total, liveCategoryCount: null, source: "fallback", updatedAt: null };
  } else {
    const stats = await readPromptStats(db());
    // The public category count is complete categories only. A null
    // (query error) falls back to the static catalog size; a real 0
    // stays 0 — an empty-but-registered library must not borrow the
    // static count. The live span is the same prompt_categories cache,
    // counted where prompt_count > 0, so static generation can read it
    // with the other totals and never scans prompts.
    const [children, liveCategories, hidden] = await Promise.all([
      countCompleteChildCategories(db()).catch(() => null),
      countCategoriesWithLivePrompts(db()),
      readHiddenCategoryStats(db()).catch(() => NO_HIDDEN),
    ]);
    const visible = visibleStats(stats?.total ?? fallback.total, stats?.free ?? fallback.free, hidden);
    value = {
      totalCount: visible.totalCount,
      freeCount: visible.freeCount,
      hiddenCategoryCount: visible.hiddenCategoryCount,
      hiddenPromptCount: visible.hiddenPromptCount,
      libraryTotalCount: visible.libraryTotalCount,
      categoryCount: children ?? PROMPT_CATEGORIES.length,
      liveCategoryCount: liveCategories,
      source: "database",
      updatedAt: stats?.updatedAt ?? null,
    };
  }
  statsMemo = { at: Date.now(), value };
  return value;
}

// Bracket access so the bundler does not bake the build-time value into the
// server bundle. `next build` is phase-production-build; a live server is not.
function isProductionBuild(): boolean {
  return process.env["NEXT_PHASE"] === "phase-production-build";
}

// Successful counts and timeouts are both cached. A timeout is null, not 0,
// and must not be retried on every page view while the table is under load.
const cachedRetiredCount = unstable_cache(() => countRetiredPrompts(db()), ["retired-count-v1"], {
  revalidate: 86400,
  tags: ["retired-count"],
});

/**
 * Retired prompts. They are never counted.
 * Null when the count cannot be read (no database, still building, timeout).
 * Never a stand-in zero.
 */
export async function getRetiredCount(): Promise<number | null> {
  // Static generation must not wait on an unindexed count of the prompts
  // table. The pages stay ISR; the first revalidation after deploy reads it.
  if (isProductionBuild()) return null;
  if (!hasDb()) return null;
  try {
    const dbState = await databaseIsLoaded();
    if (!dbState.loaded) return null;
    return await cachedRetiredCount();
  } catch (e) {
    console.error("retired count", e);
    return null;
  }
}

/**
 * Categories with at least one live prompt.
 * Taken from getPromptStats, which reads prompt_categories.prompt_count
 * (the cache behind the public total and the complete-category count).
 * Null when that cache cannot be read. Callers hide the extra number then.
 * This runs during static generation; it does not scan prompts.
 */
export async function getLiveCategoryCount(): Promise<number | null> {
  try {
    return (await getPromptStats()).liveCategoryCount;
  } catch (e) {
    console.error("live category count", e);
    return null;
  }
}

function isTimeout(e: unknown): boolean {
  return isStatementTimeout(e);
}

async function timed<T>(
  run: (tx: ReturnType<typeof db>) => Promise<T>,
  opts?: { timeoutMs?: number; search?: boolean },
): Promise<T> {
  // Never above the existing 2.5s cap. Search passes a shorter cap so a
  // bad plan can switch before the page is late.
  const timeoutMs = clampStatementTimeout(opts?.timeoutMs ?? 2500);
  const result = await db().begin(async (tx) => {
    await tx.unsafe(`set local statement_timeout = '${timeoutMs}ms'`);
    // Keeps the GIN bitmap exact for this transaction (see SEARCH_WORK_MEM).
    if (opts?.search) await tx.unsafe(`set local work_mem = '${SEARCH_WORK_MEM}'`);
    return run(tx as unknown as ReturnType<typeof db>);
  });
  return result as T;
}

const failedPage = (): PromptPage => ({ prompts: [], nextCursor: null, hasPrev: false, prevCursor: null, failed: true });

// Category listing is one index range of ~1,025 rows. Sequential scans are
// discouraged so a bad plan cannot walk the whole prompts table inside the
// statement timeout. Search keeps the shared timeout without this switch.
async function indexedRead<T>(run: (tx: ReturnType<typeof db>) => Promise<T>): Promise<T> {
  const result = await db().begin(async (tx) => {
    await tx.unsafe("set local statement_timeout = '2500ms'");
    await tx.unsafe("set local enable_seqscan = off");
    return run(tx as unknown as ReturnType<typeof db>);
  });
  return result as T;
}

export async function listCategoryPrompts(category: string, page: number | null = 1): Promise<PromptPage> {
  const state = await databaseIsLoaded();
  if (!state.loaded) {
    if (hasDb()) throw new DbUnavailableError("category prompts unavailable");
    return fallbackCategoryPage(category, page);
  }
  try {
    const result = await indexedRead((tx) => listCategoryPage(tx, category, page));
    const onFirst = page == null || page === 1;
    if (onFirst && result.prompts.length === 0 && fallbackIsFreeOnly(category)) {
      const local = fallbackCategoryPage(category, page);
      if (local.prompts.length > 0) return local;
    }
    return result;
  } catch (e) {
    if (isTimeout(e)) return failedPage();
    console.error("listCategoryPrompts", e);
    if (hasDb()) throw new DbUnavailableError("category prompts unavailable");
    return fallbackCategoryPage(category, page);
  }
}

const CATEGORY_EXPORT_CAP = 5000;

async function bulkRead<T>(run: (tx: ReturnType<typeof db>) => Promise<T>): Promise<T> {
  const result = await db().begin(async (tx) => {
    await tx.unsafe("set local statement_timeout = '8000ms'");
    await tx.unsafe("set local enable_seqscan = off");
    return run(tx as unknown as ReturnType<typeof db>);
  });
  return result as T;
}

export async function listCategoryPromptsAll(category: string): Promise<{ prompts: Prompt[]; failed: boolean }> {
  const state = await databaseIsLoaded();
  if (!state.loaded) return { prompts: fallbackCategoryPrompts(category), failed: false };
  try {
    const page = await bulkRead((tx) => listCategoryPage(tx, category, 1, CATEGORY_EXPORT_CAP));
    if (page.prompts.length === 0 && fallbackIsFreeOnly(category)) {
      const local = fallbackCategoryPrompts(category);
      if (local.length > 0) return { prompts: local, failed: false };
    }
    return { prompts: page.prompts, failed: false };
  } catch (e) {
    if (isTimeout(e)) return { prompts: [], failed: true };
    console.error("listCategoryPromptsAll", e);
    return { prompts: [], failed: true };
  }
}

export async function listCategoryPromptSlice(category: string, page: number, limit: number): Promise<{ prompts: Prompt[]; failed: boolean }> {
  const safePage = Number.isInteger(page) && page > 0 ? page : 1;
  const safeLimit = Number.isInteger(limit) && limit > 0 ? Math.min(limit, 100) : 25;
  const state = await databaseIsLoaded();
  if (!state.loaded) {
    const items = fallbackCategoryPrompts(category);
    const start = (safePage - 1) * safeLimit;
    return { prompts: items.slice(start, start + safeLimit), failed: false };
  }
  try {
    const result = await indexedRead((tx) => listCategoryPage(tx, category, safePage, safeLimit));
    return { prompts: result.prompts, failed: false };
  } catch (e) {
    if (isTimeout(e)) return { prompts: [], failed: true };
    console.error("listCategoryPromptSlice", e);
    return { prompts: [], failed: true };
  }
}

export async function searchPrompts(query: string, cursor: string | null): Promise<PromptPage> {
  const q = query.trim().slice(0, 80);
  if (q.length < 2) return { prompts: [], nextCursor: null, hasPrev: false, prevCursor: null };
  const state = await databaseIsLoaded();
  if (!state.loaded) return fallbackSearchPage(q, cursor);
  const passes = searchPasses(q, await commonSearchElems(db()));
  if (passes.length === 0) return { prompts: [], nextCursor: null, hasPrev: false, prevCursor: null };
  const run = async (pass: (typeof passes)[number]) => {
    const startedAt = Date.now();
    const words = searchQueryForDb(q).toLowerCase().match(/[a-z0-9]+/g) ?? [];
    // A single word uses production's page exactly: one transaction, the id
    // walk (or the fence retry), the title scan and the category check,
    // under that pass's timeout. Nothing is split out and nothing is added
    // before it returns.
    const single = words.length < 2;
    let page = await timed((tx) => searchPromptPage(tx, q, cursor, {
      trigram: state.trigram,
      ftsFence: pass.ftsFence,
      ftsTimeoutMs: pass.timeoutMs,
      // Each statement keeps the full cap. The shared shrinking budget was
      // cutting the title scan to 200ms and cancelling the walk.
      ...(single ? { steadyTimeout: true } : { scope: "fts" as const }),
    }), { timeoutMs: pass.timeoutMs, search: true });
    if (single) {
      // The walk has returned. The other number is a new transaction with
      // its own cap. It does not read the walk clock.
      if (page.nextCursor == null && exactLexemeTsquery(searchQueryForDb(q))) {
        try {
          const extra = await timed((tx) => searchPromptPage(tx, q, cursor, {
            trigram: state.trigram,
            ftsFence: true,
            ftsTimeoutMs: FTS_FENCE_TIMEOUT_MS,
            scope: "alternate",
            steadyTimeout: true,
          }), { timeoutMs: FTS_FENCE_TIMEOUT_MS, search: true });
          page = mergePromptPages(page, extra);
        } catch (e) {
          if (!isTimeout(e)) throw e;
          if (page.prompts.length === 0) throw e;
        }
      }
    } else {
      const leftover = () => Math.trunc(pass.timeoutMs - (Date.now() - startedAt));
      const follow = async (scope: "extra" | "alternate", timeoutMs: number) => {
        const extra = await timed((tx) => searchPromptPage(tx, q, cursor, {
          trigram: state.trigram,
          ftsFence: scope === "alternate" || pass.ftsFence,
          ftsTimeoutMs: timeoutMs,
          scope,
        }), { timeoutMs, search: true });
        page = mergePromptPages(page, extra);
      };
      const extraBudget = leftover();
      if (extraBudget >= 200 && searchHasSupplements(q, state.trigram)) {
        try {
          await follow("extra", extraBudget);
        } catch (e) {
          if (!isTimeout(e)) throw e;
        }
      }
      const altBudget = leftover();
      page = await finishWithAlternate(page, {
        altBudget,
        hasAlternate: exactLexemeTsquery(searchQueryForDb(q)) != null,
        isTimeout,
        runAlternate: async () => {
          await follow("alternate", altBudget);
          return page;
        },
        merge: (_kept, extra) => extra,
      });
    }
    if (!page.searchTiming) return page;
    const searchTiming = { ...page.searchTiming, attempt: pass.attempt, plan: pass.ftsFence ? "fence" as const : "walk" as const };
    // One line, no query text. Vercel runtime logs and the page attribute
    // both carry it, so a cold page load can be split into database time
    // and everything else.
    console.info(`search-db ${formatSearchTiming(searchTiming)}`);
    return { ...page, searchTiming };
  };
  try {
    return await withTimeoutRetry(
      () => run(passes[0]),
      () => run(passes[1]),
      isTimeout,
    );
  } catch (e) {
    if (isTimeout(e)) return failedPage();
    console.error("searchPrompts", e);
    return fallbackSearchPage(q, cursor);
  }
}

export type BrowseGroup = DbGroup;
export type BrowseCategory = DbCategory;

function fallbackCategoryCards(): BrowseCategory[] {
  return PROMPT_CATEGORIES.map((c) => {
    const group = groupForSlug(c.slug);
    const listed = fallbackListedCount(c.slug);
    return {
      slug: c.slug, name: c.label, emoji: c.emoji, blurb: c.blurb, caption: c.caption || null,
      promptCount: listed, freeCount: listed, groupSlug: group.slug, groupName: group.name,
    };
  });
}

function freeOnlyCategoryMatches(query: string): BrowseCategory[] {
  const q = searchQueryForDb(query);
  return fallbackCategoryCards().filter((c) => fallbackIsFreeOnly(c.slug) && categoryQueryMatch(q, { name: c.name, slug: c.slug, blurb: c.blurb }));
}

function mergeCategoryHits(primary: BrowseCategory[], extra: BrowseCategory[]): BrowseCategory[] {
  const seen = new Set(primary.map((c) => c.slug));
  return [...extra.filter((c) => !seen.has(c.slug)), ...primary].slice(0, 12);
}

export async function listBrowseGroups(): Promise<BrowseGroup[]> {
  const state = await databaseIsLoaded();
  if (state.loaded && await countChildCategories(db()).catch(() => 0) > 0) {
    try {
      const groups = await timed((tx) => listGroups(tx));
      return groups.filter((g) => g.categories > 0);
    } catch (e) {
      console.error("listBrowseGroups", e);
    }
  }
  const cards = fallbackCategoryCards();
  return PROMPT_GROUPS.map((g) => {
    const mine = cards.filter((c) => c.groupSlug === g.slug);
    return { slug: g.slug, name: g.name, emoji: g.emoji, blurb: g.blurb, categories: mine.length, prompts: mine.reduce((n, c) => n + c.promptCount, 0) };
  }).filter((g) => g.categories > 0);
}

export async function listBrowseCategories(group: string, cursor: string | null): Promise<{ categories: BrowseCategory[]; nextCursor: string | null }> {
  const state = await databaseIsLoaded();
  if (state.loaded && await countChildCategories(db()).catch(() => 0) > 0) {
    try {
      return await timed((tx) => listChildCategories(tx, group, cursor));
    } catch (e) {
      console.error("listBrowseCategories", e);
    }
  }
  const all = fallbackCategoryCards().filter((c) => c.groupSlug === group).sort((a, b) => a.slug.localeCompare(b.slug));
  const start = cursor ? all.findIndex((c) => c.slug === cursor) + 1 : 0;
  const slice = all.slice(Math.max(0, start), Math.max(0, start) + 24);
  const next = Math.max(0, start) + 24 < all.length ? slice[slice.length - 1]?.slug || null : null;
  return { categories: slice, nextCursor: next };
}

export async function listPublicCategoryPage(page: number, limit: number): Promise<{ categories: BrowseCategory[]; total: number; failed: boolean }> {
  const safePage = Number.isInteger(page) && page > 0 ? page : 1;
  const safeLimit = Number.isInteger(limit) && limit > 0 ? Math.min(limit, 100) : 50;
  const state = await databaseIsLoaded();
  if (state.loaded && await countChildCategories(db()).catch(() => 0) > 0) {
    try {
      const offset = (safePage - 1) * safeLimit;
      const loaded = await timed(async (tx) => {
        const total = await countCompleteChildCategories(tx);
        const categories = await listPublicCategories(tx, offset, safeLimit);
        return { total, categories };
      });
      return { ...loaded, failed: false };
    } catch (e) {
      if (isTimeout(e)) return { categories: [], total: 0, failed: true };
      console.error("listPublicCategoryPage", e);
    }
  }
  const all = fallbackCategoryCards().filter(isCompleteCategory).sort((a, b) => a.slug.localeCompare(b.slug));
  const start = (safePage - 1) * safeLimit;
  return { categories: all.slice(start, start + safeLimit), total: all.length, failed: false };
}

export async function searchBrowseCategories(query: string): Promise<BrowseCategory[]> {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const state = await databaseIsLoaded();
  if (state.loaded && await countChildCategories(db()).catch(() => 0) > 0) {
    try {
      const dbHits = await timed((tx) => searchCategories(tx, query));
      // Hand-written categories that exist only in the repo are searchable
      // before any database import. Complete database rows still win on slug.
      return mergeCategoryHits(dbHits, freeOnlyCategoryMatches(query));
    } catch (e) {
      console.error("searchBrowseCategories", e);
    }
  }
  const fq = searchQueryForDb(q);
  return fallbackCategoryCards().filter((c) => categoryQueryMatch(fq, { name: c.name, slug: c.slug, blurb: c.blurb })).slice(0, 12);
}

export async function getBrowseCategory(slug: string): Promise<BrowseCategory | null> {
  const state = await databaseIsLoaded();
  if (state.loaded) {
    try {
      const row = await timed((tx) => readCategory(tx, slug));
      // A missing complete row stays missing, so an incomplete database
      // category is not resurrected. A hand-written category that ships
      // only its free prompts in the repo is still a public page.
      if (row || !fallbackIsFreeOnly(slug)) return row;
    } catch (e) {
      console.error("getBrowseCategory", e);
      throw new DbUnavailableError("category lookup failed");
    }
  }
  if (hasDb() && state.loaded) return null;
  return fallbackCategoryCards().find((c) => c.slug === slug && (isCompleteCategory(c) || fallbackIsFreeOnly(slug))) || null;
}

export type CategoryPreviewPack = {
  titles: string[];
  samples: { title: string; text: string }[];
};

// 42703 until the manual migration adds the columns. Retry occasionally
// so a migration takes effect without a process restart.
let storedPreviewDisabledUntil = 0;

function previewSamplesFromStored(value: unknown): { title: string; text: string }[] | null {
  let list = value;
  if (typeof list === "string") {
    try {
      list = JSON.parse(list);
    } catch {
      return null;
    }
  }
  if (!Array.isArray(list)) return null;
  const samples: { title: string; text: string }[] = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const title = "title" in item && typeof item.title === "string" ? item.title : "";
    const text = "text" in item && typeof item.text === "string" ? item.text : "";
    if (!title && !text) continue;
    samples.push({ title, text });
  }
  return samples;
}

async function readStoredPreview(category: string): Promise<CategoryPreviewPack | null> {
  const row = await db().begin(async (tx) => {
    await tx.unsafe("set local statement_timeout = '800ms'");
    return readStoredCategoryPreview(tx as unknown as ReturnType<typeof db>, category);
  });
  if (!row || row.titles == null || row.samples == null) return null;
  if (!Array.isArray(row.titles)) return null;
  const samples = previewSamplesFromStored(row.samples);
  if (!samples) return null;
  return { titles: row.titles.slice(0, 5), samples: samples.slice(0, 3) };
}

// Preview samples are ORDER BY sort_key LIMIT N. A sequential scan has to
// read prompts to find the lowest keys, which is what hits the 2.5s
// statement timeout. Turning seq scans off for this transaction makes the
// planner use prompts_category_sort_idx (or prompts_paid_preview_idx once
// the migration has built it) and stop after a handful of index entries.
async function previewQuery<T>(run: (tx: ReturnType<typeof db>) => Promise<T>): Promise<T> {
  const result = await db().begin(async (tx) => {
    await tx.unsafe("set local statement_timeout = '2500ms'");
    await tx.unsafe("set local enable_seqscan = off");
    return run(tx as unknown as ReturnType<typeof db>);
  });
  return result as T;
}

async function categoryPreviewPackUncached(category: string): Promise<CategoryPreviewPack> {
  const fallback = (): CategoryPreviewPack => ({
    titles: fallbackPreviewTitles(category, 5),
    samples: previewSamplesFor(category).slice(0, 3),
  });
  if (!hasDb()) return fallback();

  // Previews are blocked for hidden (and incomplete) categories:
  // readCategory only returns complete visible rows. Hand-written
  // free-only categories keep their repo previews.
  if (!fallbackIsFreeOnly(category)) {
    try {
      const row = await timed((tx) => readCategory(tx, category));
      if (!row) return { titles: [], samples: [] };
    } catch (e) {
      console.error("categoryPreviewPack visibility", e);
    }
  }

  if (Date.now() >= storedPreviewDisabledUntil) {
    try {
      const stored = await readStoredPreview(category);
      if (stored) return stored;
    } catch (e) {
      if (isUndefinedColumn(e)) {
        storedPreviewDisabledUntil = Date.now() + 10 * 60_000;
      } else if (isStatementTimeout(e) || isConnectionFailure(e)) {
        console.error("categoryPreviewPack", e);
        return fallback();
      } else {
        console.error("categoryPreviewPack", e);
      }
    }
  }

  const state = await databaseIsLoaded();
  if (!state.loaded) return fallback();
  try {
    return await previewQuery(async (tx) => {
      const titles = await dbPreviewTitles(tx, category, 5);
      const samples = await dbPreviewSamples(tx, category, 3);
      return { titles, samples };
    });
  } catch (e) {
    console.error("categoryPreviewPack", e);
    return fallback();
  }
}

let packMemo: { category: string; at: number; value: Promise<CategoryPreviewPack> } | null = null;

export function categoryPreviewPack(category: string): Promise<CategoryPreviewPack> {
  if (packMemo && packMemo.category === category && Date.now() - packMemo.at < 1000) return packMemo.value;
  const value = categoryPreviewPackUncached(category);
  packMemo = { category, at: Date.now(), value };
  return value;
}

export async function categoryPreviewTitles(category: string, n = 5): Promise<string[]> {
  const pack = await categoryPreviewPack(category);
  return pack.titles.slice(0, n);
}

export async function categoryPreviewSamples(category: string, n = 3): Promise<{ title: string; text: string }[]> {
  const pack = await categoryPreviewPack(category);
  return pack.samples.slice(0, n);
}
