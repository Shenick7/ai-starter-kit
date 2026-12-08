import "server-only";
import { unstable_cache } from "next/cache";
import { CATEGORIES } from "@/lib/tools";
import { COMPARISONS } from "@/lib/compare";
import { GUIDES } from "@/lib/guides";
import { PROMPT_CATEGORIES } from "@/lib/prompt-categories";
import { getEntries, hasDb, sql } from "@/lib/db";
import { SITE_URL } from "@/lib/util";
import { SITEMAP_URL_LIMIT } from "@/lib/sitemap-chunks";
import { categorySitemapEntries } from "@/lib/sitemap-lastmod";
import { categorySitemapSlugs, countCompleteChildCategories } from "@/lib/prompt-db";

const LAUNCH = new Date("2026-11-10T00:00:00.000Z");
const PHASE_1 = new Date("2026-11-13T00:00:00.000Z");
const PHASE_2 = new Date("2026-11-13T00:00:00.000Z");
const PHASE_3 = new Date("2026-11-14T00:00:00.000Z");
const PHASE_5 = new Date("2026-11-14T00:00:00.000Z");
const METHODOLOGY = new Date("2026-12-03T00:00:00.000Z");
// Pages created by PR #18 (2 Dec 2026).
const PR_18 = new Date("2026-12-02T00:00:00.000Z");
// Pages whose content/counts changed with PR #22 (3 Dec 2026).
const PR_22 = new Date("2026-12-03T00:00:00.000Z");

const FIXED: [string, Date][] = [
  ["", LAUNCH],
  ["/learn", PHASE_1],
  ["/search", LAUNCH],
  ["/submit", PHASE_3],
  ["/sponsor", PHASE_3],
  ["/contact", LAUNCH],
  ["/about", PHASE_1],
  ["/privacy", PHASE_1],
  ["/terms", PHASE_1],
  ["/tools", PHASE_2],
  ["/compare", PHASE_3],
  ["/prompts", PR_22],
  ["/prompts/generator", PHASE_5],
  ["/world-record", PR_22],
  ["/about/shenick-jain", PR_18],
  ["/press", PR_18],
  ["/world-record/methodology", METHODOLOGY],
];

export type SitemapEntry = { loc: string; lastmod: string };

function xmlEscape(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

async function categoryCount(): Promise<number> {
  if (!hasDb()) return PROMPT_CATEGORIES.length;
  // Same complete-only count the category files list. A database error
  // propagates so a short static catalog is not cached in place of the
  // live categories.
  const n = await countCompleteChildCategories(sql());
  return n > 0 ? n : PROMPT_CATEGORIES.length;
}

const cachedCategoryCount = unstable_cache(categoryCount, ["sitemap-category-count-v2"], {
  revalidate: 3600,
  tags: ["prompt-sitemap"],
});

// File 0 is the rest of the site. Later files are category URLs, 45,000 each.
// ~7,100 complete categories fit in file 1 (well under 45,000 and 50 MB),
// so the file is not split further: splitting would move URLs between files
// without making the read cheaper.
export async function sitemapFileCount(): Promise<number> {
  const n = await cachedCategoryCount();
  return 1 + Math.max(1, Math.ceil(n / SITEMAP_URL_LIMIT));
}

async function staticSitemapEntries(): Promise<SitemapEntry[]> {
  const fixed = FIXED.map(([p, lastModified]) => ({ loc: SITE_URL + p, lastmod: lastModified.toISOString() }));
  const cats = CATEGORIES.map((c) => ({ loc: `${SITE_URL}/category/${c.slug}`, lastmod: PHASE_3.toISOString() }));
  const guides = GUIDES.map((g) => ({ loc: `${SITE_URL}/learn/${g.slug}`, lastmod: (g.updated ? new Date(g.updated) : LAUNCH).toISOString() }));
  const tools = (await getEntries()).map((t) => ({ loc: `${SITE_URL}/tools/${t.slug}`, lastmod: PHASE_3.toISOString() }));
  const compares = COMPARISONS.map((c) => ({ loc: `${SITE_URL}/compare/${c.slug}`, lastmod: PHASE_3.toISOString() }));
  return [...fixed, ...cats, ...guides, ...tools, ...compares];
}

async function categoryFileEntries(id: number): Promise<SitemapEntry[]> {
  const offset = (id - 1) * SITEMAP_URL_LIMIT;
  if (!hasDb()) {
    return PROMPT_CATEGORIES.slice(offset, offset + SITEMAP_URL_LIMIT).map((c) => ({ loc: `${SITE_URL}/prompts/${c.slug}`, lastmod: PR_22.toISOString() }));
  }
  const n = await countCompleteChildCategories(sql());
  if (n <= 0) {
    return PROMPT_CATEGORIES.slice(offset, offset + SITEMAP_URL_LIMIT).map((c) => ({ loc: `${SITE_URL}/prompts/${c.slug}`, lastmod: PR_22.toISOString() }));
  }
  // slug + last_prompt_at only, once the migration has landed. Every
  // complete category is returned; a null lastmod falls back to PR_22
  // and does not drop the URL.
  const entries = await categorySitemapSlugs(sql(), offset, SITEMAP_URL_LIMIT);
  return categorySitemapEntries(SITE_URL, entries, PR_22);
}

const cachedCategoryFileEntries = unstable_cache(categoryFileEntries, ["sitemap-category-file-v2"], {
  revalidate: 3600,
  tags: ["prompt-sitemap"],
});

export async function sitemapEntries(id: number): Promise<SitemapEntry[]> {
  if (id === 0) return staticSitemapEntries();
  return cachedCategoryFileEntries(id);
}

export function urlsetXml(entries: SitemapEntry[]): string {
  const body = entries.map((e) => `<url><loc>${xmlEscape(e.loc)}</loc><lastmod>${e.lastmod}</lastmod></url>`).join("");
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</urlset>`;
}

export function sitemapIndexXml(ids: number[]): string {
  const body = ids.map((id) => `<sitemap><loc>${xmlEscape(`${SITE_URL}/sitemaps/${id}.xml`)}</loc></sitemap>`).join("");
  return `<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</sitemapindex>`;
}
