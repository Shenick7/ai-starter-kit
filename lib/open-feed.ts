import {
  categoriesFeedUrl,
  categoryPageUrl,
  licenseMeta,
  pdfFileUrl,
  promptsFeedUrl,
} from "./open-license";

export type FeedCategory = {
  slug: string;
  name: string;
  promptCount: number;
  groupSlug?: string | null;
  groupName?: string | null;
  blurb?: string | null;
};

export type FeedPrompt = {
  id: string;
  title: string;
  text: string;
  category: string;
};

export function parsePage(raw: string | null | undefined): number {
  if (!raw || !/^[1-9]\d{0,3}$/.test(raw)) return 1;
  const n = Number(raw);
  return n >= 1 && n <= 9999 ? n : 1;
}

export function parseLimit(raw: string | null | undefined, fallback: number, max: number): number {
  if (!raw || !/^[1-9]\d{0,5}$/.test(raw)) return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1) return fallback;
  return Math.min(n, max);
}

export function categoryCard(category: FeedCategory) {
  return {
    slug: category.slug,
    name: category.name,
    promptCount: category.promptCount,
    group: category.groupName || null,
    url: categoryPageUrl(category.slug),
    promptsUrl: promptsFeedUrl(category.slug),
    pdfUrl: pdfFileUrl(category.slug),
  };
}

export function categoriesFeed(input: { page: number; limit: number; total: number; categories: FeedCategory[] }) {
  const pages = Math.max(1, Math.ceil(Math.max(0, input.total) / input.limit));
  return {
    ...licenseMeta(),
    page: input.page,
    limit: input.limit,
    total: input.total,
    pages,
    nextUrl: input.page < pages ? categoriesFeedUrl(input.page + 1, input.limit) : null,
    categories: input.categories.map(categoryCard),
  };
}

export function promptsFeed(input: { category: FeedCategory; prompts: FeedPrompt[] }) {
  return {
    ...licenseMeta(),
    category: {
      ...categoryCard(input.category),
      blurb: input.category.blurb || null,
    },
    count: input.prompts.length,
    prompts: input.prompts.map((prompt) => ({
      id: prompt.id,
      title: prompt.title,
      text: prompt.text,
      category: prompt.category,
      url: categoryPageUrl(input.category.slug),
    })),
  };
}

export function excerpt(text: string, max = 280): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat;
  return `${flat.slice(0, max - 1).trimEnd()}…`;
}

export function searchFeed(input: { query: string; categories: FeedCategory[]; prompts: FeedPrompt[] }) {
  return {
    ...licenseMeta(),
    query: input.query,
    categories: input.categories.map(categoryCard),
    prompts: input.prompts.map((prompt) => ({
      id: prompt.id,
      title: prompt.title,
      excerpt: excerpt(prompt.text),
      category: prompt.category,
      url: categoryPageUrl(prompt.category),
    })),
  };
}
