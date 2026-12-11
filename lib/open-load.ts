import "server-only";
import type { McpLibrary } from "./mcp";
import { categoriesFeed, promptsFeed, searchFeed, type FeedCategory, type FeedPrompt } from "./open-feed";
import { isPublicSlug } from "./open-license";
import type { Prompt } from "./prompt-types";
import {
  getBrowseCategory,
  getPromptStats,
  listCategoryPromptSlice,
  listCategoryPromptsAll,
  listPublicCategoryPage,
  searchBrowseCategories,
  searchPrompts,
  type BrowseCategory,
} from "./prompt-store";

function toFeedCategory(category: BrowseCategory): FeedCategory {
  return {
    slug: category.slug,
    name: category.name,
    promptCount: category.promptCount,
    groupSlug: category.groupSlug,
    groupName: category.groupName,
    blurb: category.blurb,
  };
}

function toFeedPrompt(prompt: Prompt): FeedPrompt {
  return { id: prompt.id, title: prompt.title, text: prompt.text, category: prompt.category };
}

export async function loadCategoriesFeed(page: number, limit: number) {
  const listed = await listPublicCategoryPage(page, limit);
  if (listed.failed) return { ok: false as const, status: 503 as const };
  return {
    ok: true as const,
    body: categoriesFeed({
      page,
      limit,
      total: listed.total,
      categories: listed.categories.map(toFeedCategory),
    }),
  };
}

export async function loadPromptsFeed(slug: string) {
  if (!isPublicSlug(slug)) return { ok: false as const, status: 404 as const };
  const category = await getBrowseCategory(slug);
  if (!category) return { ok: false as const, status: 404 as const };
  const loaded = await listCategoryPromptsAll(slug);
  if (loaded.failed) return { ok: false as const, status: 503 as const };
  return {
    ok: true as const,
    body: promptsFeed({
      category: toFeedCategory(category),
      prompts: loaded.prompts.map(toFeedPrompt),
    }),
  };
}

export async function loadSearchFeed(query: string, limit: number) {
  const q = query.trim().slice(0, 80);
  if (q.length < 2) return { ok: true as const, body: searchFeed({ query: q, categories: [], prompts: [] }) };
  const [categories, page] = await Promise.all([searchBrowseCategories(q), searchPrompts(q, null)]);
  if (page.failed) return { ok: false as const, status: 503 as const };
  return {
    ok: true as const,
    body: searchFeed({
      query: q,
      categories: categories.map(toFeedCategory),
      prompts: page.prompts.slice(0, limit).map(toFeedPrompt),
    }),
  };
}

export async function loadCategoryPdfSource(slug: string) {
  if (!isPublicSlug(slug)) return { ok: false as const, status: 404 as const };
  const category = await getBrowseCategory(slug);
  if (!category) return { ok: false as const, status: 404 as const };
  const loaded = await listCategoryPromptsAll(slug);
  if (loaded.failed) return { ok: false as const, status: 503 as const };
  return {
    ok: true as const,
    category,
    prompts: loaded.prompts.map((prompt) => ({
      id: prompt.id,
      title: prompt.title,
      text: prompt.text,
      useCase: prompt.useCase,
    })),
  };
}

export function liveMcpLibrary(): McpLibrary {
  return {
    async search(query, limit) {
      const [categories, page] = await Promise.all([searchBrowseCategories(query), searchPrompts(query, null)]);
      if (page.failed) throw new Error("search failed");
      return {
        categories: categories.map(toFeedCategory),
        prompts: page.prompts.slice(0, limit).map(toFeedPrompt),
      };
    },
    async listCategories(page, limit) {
      const listed = await listPublicCategoryPage(page, limit);
      if (listed.failed) throw new Error("categories failed");
      return { categories: listed.categories.map(toFeedCategory), total: listed.total };
    },
    async getCategoryPrompts(slug, page, limit) {
      const category = await getBrowseCategory(slug);
      if (!category) return null;
      const slice = await listCategoryPromptSlice(slug, page, limit);
      if (slice.failed) throw new Error("prompts failed");
      return {
        category: toFeedCategory(category),
        prompts: slice.prompts.map(toFeedPrompt),
        total: category.promptCount,
      };
    },
    async stats() {
      const stats = await getPromptStats();
      return {
        totalPrompts: stats.totalCount,
        completeCategories: stats.categoryCount,
        source: stats.source,
      };
    },
  };
}
