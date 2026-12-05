import "server-only";
import { hasDb, sql as db } from "./db";
import { applyPromptSchema, refreshPromptStats } from "./prompt-schema";
import { listCategoryPage, listChildCategories, listGroups, previewSamples as dbPreviewSamples, previewTitles as dbPreviewTitles, readCategory, readPromptStats, countRetiredPrompts, searchCategories, searchPromptPage, countChildCategories, countCompleteChildCategories, isCompleteCategory, type DbCategory, type DbGroup, type PromptPage } from "./prompt-db";
import { previewSamplesFor } from "./pack-previews";
import { fallbackCategoryPage, fallbackPreviewTitles, fallbackSearchPage, fallbackStats } from "./prompt-fallback";
import { PROMPT_CATEGORIES } from "./prompt-categories";
import { groupForSlug, PROMPT_GROUPS } from "./prompt-groups";

export type { PromptPage } from "./prompt-db";
export { PROMPT_PAGE_SIZE } from "./prompt-db";

export type PromptStats = {
  totalCount: number;
  freeCount: number;
  categoryCount: number;
  source: "database" | "fallback";
  updatedAt: Date | null;
};

let schemaPromise: Promise<{ ok: boolean; trigram: boolean }> | null = null;

function schema(): Promise<{ ok: boolean; trigram: boolean }> {
  if (!hasDb()) return Promise.resolve({ ok: false, trigram: false });
  if (!schemaPromise) {
    schemaPromise = (async () => {
      const trigram = (await applyPromptSchema(db())).trigram;
      return { ok: true, trigram };
    })().catch((e) => {
      schemaPromise = null;
      console.error("prompt schema", e);
      return { ok: false, trigram: false };
    });
  }
  return schemaPromise;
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
    await refreshPromptStats(db());
    return { loaded: true, trigram: ready.trigram };
  } catch (e) {
    console.error("prompt stats", e);
    return { loaded: false, trigram: false };
  }
}

export async function getPromptStats(): Promise<PromptStats> {
  if (statsMemo && Date.now() - statsMemo.at < 60_000) return statsMemo.value;
  const dbState = await databaseIsLoaded();
  const fallback = fallbackStats();
  let value: PromptStats;
  if (!dbState.loaded) {
    value = { totalCount: fallback.total, freeCount: fallback.free, categoryCount: PROMPT_CATEGORIES.length, source: "fallback", updatedAt: null };
  } else {
    const stats = await readPromptStats(db());
    // The public category count is complete categories only. A null
    // (query error) falls back to the static catalog size; a real 0
    // stays 0 — an empty-but-registered library must not borrow the
    // static count.
    const children = await countCompleteChildCategories(db()).catch(() => null);
    value = {
      totalCount: stats?.total ?? fallback.total,
      freeCount: stats?.free ?? fallback.free,
      categoryCount: children ?? PROMPT_CATEGORIES.length,
      source: "database",
      updatedAt: stats?.updatedAt ?? null,
    };
  }
  statsMemo = { at: Date.now(), value };
  return value;
}

/** Live count of retired prompts (failed a uniqueness check). 0 if the DB is not reachable. */
export async function getRetiredCount(): Promise<number> {
  const dbState = await databaseIsLoaded();
  if (!dbState.loaded) return 0;
  try {
    return await countRetiredPrompts(db());
  } catch (e) {
    console.error("retired count", e);
    return 0;
  }
}

function isTimeout(e: unknown): boolean {
  return typeof e === "object" && e !== null && "code" in e && (e as { code?: string }).code === "57014";
}

async function timed<T>(run: (tx: ReturnType<typeof db>) => Promise<T>): Promise<T> {
  const result = await db().begin(async (tx) => {
    await tx.unsafe("set local statement_timeout = '2500ms'");
    return run(tx as unknown as ReturnType<typeof db>);
  });
  return result as T;
}

const failedPage = (): PromptPage => ({ prompts: [], nextCursor: null, hasPrev: false, prevCursor: null, failed: true });

export async function listCategoryPrompts(category: string, cursor: string | null): Promise<PromptPage> {
  const state = await databaseIsLoaded();
  if (!state.loaded) return fallbackCategoryPage(category, cursor);
  try {
    return await timed((tx) => listCategoryPage(tx, category, cursor));
  } catch (e) {
    if (isTimeout(e)) return failedPage();
    console.error("listCategoryPrompts", e);
    return fallbackCategoryPage(category, cursor);
  }
}

export async function searchPrompts(query: string, cursor: string | null): Promise<PromptPage> {
  const q = query.trim();
  if (q.length < 2) return { prompts: [], nextCursor: null, hasPrev: false, prevCursor: null };
  const state = await databaseIsLoaded();
  if (!state.loaded) return fallbackSearchPage(q, cursor);
  try {
    return await timed((tx) => searchPromptPage(tx, q, cursor, { trigram: state.trigram }));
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
    return {
      slug: c.slug, name: c.label, emoji: c.emoji, blurb: c.blurb, caption: c.caption || null,
      promptCount: 1025, freeCount: 25, groupSlug: group.slug, groupName: group.name,
    };
  });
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

export async function searchBrowseCategories(query: string): Promise<BrowseCategory[]> {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const state = await databaseIsLoaded();
  if (state.loaded && await countChildCategories(db()).catch(() => 0) > 0) {
    try {
      return await timed((tx) => searchCategories(tx, query));
    } catch (e) {
      console.error("searchBrowseCategories", e);
    }
  }
  return fallbackCategoryCards().filter((c) => c.name.toLowerCase().includes(q) || c.slug.includes(q) || c.blurb.toLowerCase().includes(q)).slice(0, 12);
}

export async function getBrowseCategory(slug: string): Promise<BrowseCategory | null> {
  const state = await databaseIsLoaded();
  if (state.loaded) {
    try {
      // readCategory returns null for a missing OR incomplete category;
      // return that null directly so the static fallback below cannot
      // resurrect an incomplete category onto the public site.
      return await timed((tx) => readCategory(tx, slug));
    } catch (e) {
      console.error("getBrowseCategory", e);
    }
  }
  // Fallback cards are complete by construction (1,025 prompts, 25 free),
  // but filter anyway so this path can never surface an incomplete
  // category if a card's counts ever change.
  return fallbackCategoryCards().filter(isCompleteCategory).find((c) => c.slug === slug) || null;
}

export async function categoryPreviewTitles(category: string, n = 5): Promise<string[]> {
  const state = await databaseIsLoaded();
  if (!state.loaded) return fallbackPreviewTitles(category, n);
  try {
    return await timed((tx) => dbPreviewTitles(tx, category, n));
  } catch (e) {
    console.error("categoryPreviewTitles", e);
    return fallbackPreviewTitles(category, n);
  }
}

export async function categoryPreviewSamples(category: string, n = 3): Promise<{ title: string; text: string }[]> {
  const state = await databaseIsLoaded();
  if (!state.loaded) return previewSamplesFor(category).slice(0, n);
  try {
    return await timed((tx) => dbPreviewSamples(tx, category, n));
  } catch (e) {
    console.error("categoryPreviewSamples", e);
    return previewSamplesFor(category).slice(0, n);
  }
}
