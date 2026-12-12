import "server-only";
import promptsChat from "@/data/prompts-chat.json";

// Openly licensed prompt collections from other projects, shown with credit.
// They are NOT counted in the site's headline prompt total, and their pages
// stay noindex until Shenick has reviewed a sample (decision of 12 Dec 2026:
// only unique, quality-checked prompts count toward "largest").

export type OpenPrompt = { id: string; title: string; text: string; contributor: string; forDevs: boolean };

export type OpenCollection = {
  slug: string;
  name: string;
  sourceName: string;
  sourceUrl: string;
  licenseName: string;
  licenseUrl: string;
  sourceCommit: string;
  importedOn: string;
  credit: string;
  reviewed: boolean;
  prompts: OpenPrompt[];
};

export const PROMPTS_CHAT: OpenCollection = {
  slug: "prompts-chat",
  name: "prompts.chat community prompts",
  sourceName: "prompts.chat (formerly Awesome ChatGPT Prompts)",
  sourceUrl: "https://github.com/f/prompts.chat",
  licenseName: "CC0 1.0 Universal (public domain)",
  licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
  sourceCommit: "38fd8a9bf209f16a90cfe988a0e1905a2d0cf110",
  importedOn: "12 December 2026",
  credit: "Prompts from prompts.chat and its contributors, dedicated to the public domain under CC0 1.0.",
  reviewed: false,
  prompts: promptsChat as OpenPrompt[],
};

export const OPEN_COLLECTIONS: OpenCollection[] = [PROMPTS_CHAT];

export const OPEN_PAGE_SIZE = 50;

export function openCollectionBySlug(slug: string): OpenCollection | undefined {
  return OPEN_COLLECTIONS.find((c) => c.slug === slug);
}

export function openPage(c: OpenCollection, page: number, q = "") {
  const needle = q.trim().toLowerCase();
  const list = needle
    ? c.prompts.filter((p) => p.title.toLowerCase().includes(needle) || p.text.toLowerCase().includes(needle))
    : c.prompts;
  const pageCount = Math.max(1, Math.ceil(list.length / OPEN_PAGE_SIZE));
  const safe = Math.min(Math.max(1, Math.floor(page) || 1), pageCount);
  return { total: list.length, page: safe, pageCount, prompts: list.slice((safe - 1) * OPEN_PAGE_SIZE, safe * OPEN_PAGE_SIZE) };
}
