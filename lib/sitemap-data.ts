import "server-only";
import { unstable_cache } from "next/cache";
import { CATEGORIES } from "@/lib/tools";
import { COMPARISONS } from "@/lib/compare";
import { ALL_GUIDES as GUIDES } from "@/lib/all-guides";
import { PROMPT_CATEGORIES } from "@/lib/prompt-categories";
import { getEntries } from "@/lib/db";
import { SITE_URL } from "@/lib/util";
import { SITEMAP_URL_LIMIT } from "@/lib/sitemap-chunks";
import { isHandWrittenCategory } from "@/lib/seo-index-gate";
import { FREE_ONLY_CATEGORY_SLUGS } from "@/lib/free-only-categories";
import { STATIC_SITEMAP_PATHS } from "@/lib/sitemap-paths";
import { getGroupSitemap, getNoindexCategorySlugs, getPublishedCollections, listCategorySitemapRows, listCompleteCategorySlugs, listHiddenCategorySlugs, promptStatsUpdatedAt, type CategorySitemapRow } from "@/lib/seo-queries";

export type SitemapEntry = { loc: string; lastmod?: string };
export type SitemapFile = { id: number; lastmod?: string };

function xmlEscape(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function loc(path: string): SitemapEntry {
  return { loc: `${SITE_URL}${path}` };
}

// File count uses the complete-category total, not the gated total. Gating
// only removes URLs, and the library is far under the 45,000 URL file cap,
// so the index shape does not depend on the slow opening-share query.
export async function sitemapFiles(): Promise<SitemapFile[]> {
  const all = await listCompleteCategorySlugs();
  const n = all ? all.length : PROMPT_CATEGORIES.length;
  const categoryFiles = Math.max(1, Math.ceil(Math.max(n, 1) / SITEMAP_URL_LIMIT));
  const newestGuide = GUIDES.map((g) => g.updated).filter((d): d is string => Boolean(d)).sort().at(-1);
  const statsAt = await promptStatsUpdatedAt();
  const files: SitemapFile[] = [{ id: 0, lastmod: newestGuide ? new Date(newestGuide).toISOString() : undefined }];
  for (let id = 1; id <= categoryFiles; id++) files.push({ id, lastmod: statsAt ?? undefined });
  return files;
}

export async function sitemapFileCount(): Promise<number> {
  return (await sitemapFiles()).length;
}

async function candidateCategoryRows(): Promise<CategorySitemapRow[]> {
  const rows = await listCategorySitemapRows();
  const base = rows ?? PROMPT_CATEGORIES.map((c) => ({ slug: c.slug, lastmod: null }));
  // Hand-written categories that ship only their free prompts are not in the
  // database yet. Include them the same way as the other hand-written slugs,
  // without a database write. Complete rows already in `base` are not repeated.
  const seen = new Set(base.map((row) => row.slug));
  // A hidden category is absent from `base`; never re-add it as an extra.
  const hidden = new Set(rows ? await listHiddenCategorySlugs() : []);
  const extras = rows
    ? FREE_ONLY_CATEGORY_SLUGS.filter((slug) => !seen.has(slug) && !hidden.has(slug) && isHandWrittenCategory(slug)).map((slug) => ({ slug, lastmod: null }))
    : [];
  // Template-built categories never go in the sitemap (lib/seo-index-gate.ts).
  return [...base, ...extras].filter((row) => isHandWrittenCategory(row.slug));
}

// Throws when the gate query fails, so a failure is not stored for a day.
async function gatedCategoryRows(): Promise<CategorySitemapRow[]> {
  const all = await candidateCategoryRows();
  const blocked = await getNoindexCategorySlugs();
  console.log(`seo noindex ${blocked.length} of ${all.length} complete categories`);
  const block = new Set(blocked);
  return all.filter((row) => !block.has(row.slug));
}

const cachedGatedCategoryRows = unstable_cache(gatedCategoryRows, ["sitemap-category-file-v5"], {
  revalidate: 86400,
  tags: ["prompt-sitemap"],
});

async function indexableCategoryRows(): Promise<CategorySitemapRow[]> {
  try {
    return await cachedGatedCategoryRows();
  } catch (e) {
    // A failed gate must not fail the deploy. Hand-checked pages still
    // noindex themselves from their own 25-row check. This response lists
    // every complete hand-written category; the data cache does not keep
    // it, so the next request retries the gate instead of serving this
    // for a day.
    console.error("sitemap indexing gate unavailable", e);
    return candidateCategoryRows();
  }
}

export async function sitemapEntries(id: number): Promise<SitemapEntry[]> {
  if (id === 0) {
    const statsAt = await promptStatsUpdatedAt();
    const libraryPaths = new Set(["", "/prompts", "/prompts/popular", "/prompts/how-many-ai-prompts", "/largest-ai-prompt-library", "/largest-ai-prompt-library/methodology", "/collections"]);
    const fixed = STATIC_SITEMAP_PATHS.map((p) => ({ ...loc(p), ...(statsAt && libraryPaths.has(p) ? { lastmod: statsAt } : {}) }));
    const cats = CATEGORIES.map((c) => loc(`/category/${c.slug}`));
    const guides = GUIDES.map((g) => ({ ...loc(`/learn/${g.slug}`), ...(g.updated ? { lastmod: new Date(`${g.updated}T00:00:00.000Z`).toISOString() } : {}) }));
    const tools = (await getEntries()).map((t) => loc(`/tools/${t.slug}`));
    const compares = COMPARISONS.map((c) => loc(`/compare/${c.slug}`));
    const collections = (await getPublishedCollections()).map((c) => loc(`/collections/${c.slug}`));
    const groups = (await getGroupSitemap()) ?? [];
    const groupUrls: SitemapEntry[] = [];
    for (const g of groups) {
      groupUrls.push(loc(`/prompts/groups/${g.slug}`));
      for (let page = 2; page <= g.pages; page++) groupUrls.push(loc(`/prompts/groups/${g.slug}/${page}`));
    }
    return [...fixed, ...cats, ...guides, ...tools, ...compares, ...collections, ...groupUrls];
  }
  const rows = await indexableCategoryRows();
  const offset = (id - 1) * SITEMAP_URL_LIMIT;
  return rows.slice(offset, offset + SITEMAP_URL_LIMIT).map((row) => ({ ...loc(`/prompts/${row.slug}`), ...(row.lastmod ? { lastmod: row.lastmod } : {}) }));
}

export function urlsetXml(entries: SitemapEntry[]): string {
  const body = entries.map((e) => {
    const last = e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : "";
    return `<url><loc>${xmlEscape(e.loc)}</loc>${last}</url>`;
  }).join("");
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</urlset>`;
}

export function sitemapIndexXml(files: SitemapFile[]): string {
  // One <sitemap> per line so a line-based lastmod count sees every file.
  const body = files.map((f) => {
    const last = f.lastmod ? `<lastmod>${f.lastmod}</lastmod>` : "";
    return `<sitemap><loc>${xmlEscape(`${SITE_URL}/sitemaps/${f.id}.xml`)}</loc>${last}</sitemap>`;
  }).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</sitemapindex>\n`;
}
