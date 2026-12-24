import "server-only";
import { unstable_cache } from "next/cache";
import type postgres from "postgres";
import { hasDb, sql } from "@/lib/db";
import { isUndefinedColumn } from "@/lib/db-errors";
import { COMPLETE_FREE_COUNT, COMPLETE_PROMPT_COUNT, hiddenColumnAvailable, visibleOnly } from "@/lib/prompt-db";
import { COLLECTIONS, MIN_COLLECTION_CATEGORIES, type CollectionDef } from "@/lib/seo-collections";
import { INDEX_GATE_MAX_SAME_OPENING_SHARE, handWrittenCategorySlugs } from "@/lib/seo-index-gate";

type Sql = ReturnType<typeof postgres>;

export const GROUP_PAGE_SIZE = 100;

// First four whitespace-separated words, lowercased. This is the audit's
// same-first-four signal without a regex: a regex over every free prompt
// timed out (statement_timeout) while the preview was building. Constant
// SQL, no user input. Punctuation stays attached to the word.
const OPENING = `lower(split_part(p.body, ' ', 1) || ' ' || split_part(p.body, ' ', 2) || ' ' || split_part(p.body, ' ', 3) || ' ' || split_part(p.body, ' ', 4))`;

// The first 25 rows of a category by (sort_key, id), read through
// prompts_category_sort_idx (category, is_free, sort_key, id). Without an
// is_free condition that index cannot return rows in sort_key order, so
// Postgres read and sorted all ~1,025 rows of every category: the
// sitemap gate went from 25 index rows per category to ~180 heap pages
// and timed out at 40s (23 Dec, after the all-free change). Two index
// ranges, one per is_free value, each stop at 25; a merge keeps the
// first 25 overall. Same rows as the all-free query, gate run 15.8s cold.
// ${alias}.slug or a bound value goes in place of CATEGORY.
export function first25Bodies(category: string): string {
  return `select body from (
    (select body, sort_key, id from prompts p
      where p.category = ${category} and p.is_free and not p.retired
      order by p.sort_key, p.id limit 25)
    union all
    (select body, sort_key, id from prompts p
      where p.category = ${category} and not p.is_free and not p.retired
      order by p.sort_key, p.id limit 25)
  ) first_rows order by sort_key, id limit 25`;
}

export type SeoCategoryCard = {
  slug: string;
  name: string;
  emoji: string;
  blurb: string;
  caption: string | null;
  freeCount: number;
  promptCount: number;
  groupName: string;
};

export type SeoGroup = {
  slug: string;
  name: string;
  emoji: string;
  blurb: string;
  categories: number;
};

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function db(): Sql | null {
  if (!hasDb()) return null;
  return sql();
}

// Hidden categories (Mission 10.5M) leave every public SEO surface.
// Pre-migration the column is absent and nothing can be hidden, so the
// fragment is empty and reads stay visible.
export async function listHiddenCategorySlugs(): Promise<string[]> {
  const q = db();
  if (!q || !(await hiddenColumnAvailable(q))) return [];
  try {
    const rows = await q<{ slug: string }[]>`
      select slug from prompt_categories
      where parent_slug is not null and hidden_at is not null
    `;
    return rows.map((r) => r.slug);
  } catch (e) {
    console.error("seo hidden slugs", e);
    return [];
  }
}

export type CategorySitemapRow = { slug: string; lastmod: string | null };

function sitemapLastmod(value: Date | string | null): string | null {
  if (value == null) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

// Prefer last_prompt_at once scripts/migrate-public-reads.sql has been run.
// Until then the column does not exist: read slugs only. Never join prompts.
export async function listCategorySitemapRows(): Promise<CategorySitemapRow[] | null> {
  const q = db();
  if (!q) return null;
  const vis = visibleOnly(q, "prompt_categories", await hiddenColumnAvailable(q));
  try {
    const rows = await q<{ slug: string; lastmod: Date | string | null }[]>`
      select slug, last_prompt_at as lastmod
      from prompt_categories
      where parent_slug is not null
        and prompt_count >= ${COMPLETE_PROMPT_COUNT}
        and free_count >= ${COMPLETE_FREE_COUNT} ${vis}
      order by slug
    `;
    return rows.map((r) => ({ slug: r.slug, lastmod: sitemapLastmod(r.lastmod) }));
  } catch (e) {
    // 42703: last_prompt_at is not on production until the manual migration.
    // Any other error also falls through to the slug read, which does not
    // touch that column or the prompts table.
    if (!isUndefinedColumn(e)) console.error("seo category sitemap rows", e);
  }
  const slugs = await listCompleteCategorySlugs();
  if (!slugs) return null;
  return slugs.map((slug) => ({ slug, lastmod: null }));
}

export async function listCompleteCategorySlugs(): Promise<string[] | null> {
  const q = db();
  if (!q) return null;
  try {
    const vis = visibleOnly(q, "prompt_categories", await hiddenColumnAvailable(q));
    const rows = await q<{ slug: string }[]>`
      select slug from prompt_categories
      where parent_slug is not null
        and prompt_count >= ${COMPLETE_PROMPT_COUNT}
        and free_count >= ${COMPLETE_FREE_COUNT} ${vis}
      order by slug
    `;
    return rows.map((r) => r.slug);
  } catch (e) {
    console.error("seo category slugs", e);
    return null;
  }
}

// Categories whose opening sample mostly shares an opening. One lateral
// index lookup of the first 25 rows per category (prompts_category_sort_idx);
// all-free keeps the same first-25 sample, legacy is_free is not consulted. No join
// across the whole prompts table, and no new index. Cached by the caller.
//
// Only hand-written slugs are checked. The sitemap drops every other
// category before it reads this list, so sampling all ~10,200 complete
// categories read ~188,000 pages for nothing and ran 38.1s against the
// 40s cap (24 Dec, production, read-only EXPLAIN ANALYZE). The 194
// hand-written categories read ~3,700 pages in 0.84s and give the same
// blocked list for every slug the sitemap can show.
export async function listNoindexCategorySlugs(slugs: readonly string[] = handWrittenCategorySlugs()): Promise<string[] | null> {
  const q = db();
  if (!q) return null;
  const checked = slugs.filter((s) => SLUG.test(s));
  if (checked.length === 0) return [];
  const vis = (await hiddenColumnAvailable(q)) ? "and c.hidden_at is null" : "";
  try {
    const rows = await q.begin(async (tx) => {
      // The category index has to be used. A sequential scan of prompts is
      // what made the old sitemap lastmod query take ~23s.
      await tx.unsafe("set local enable_seqscan = off");
      await tx.unsafe("set local statement_timeout = '40000ms'");
      return await tx.unsafe(`
        select slug from (
          select category as slug,
                 count(*) filter (where n > 1)::float / nullif(count(*), 0) as share
          from (
            select category, opening, count(*) over (partition by category, opening) as n
            from (
              select c.slug as category, ${OPENING} as opening
              from prompt_categories c
              join lateral (
                ${first25Bodies("c.slug")}
              ) p on true
              where c.parent_slug is not null
                and c.prompt_count >= ${Number(COMPLETE_PROMPT_COUNT)}
                and c.free_count >= ${Number(COMPLETE_FREE_COUNT)} ${vis}
                and c.slug = any($1::text[])
            ) openings
            where opening is not null and opening <> ''
          ) marked
          group by category
        ) shares
        where share > ${Number(INDEX_GATE_MAX_SAME_OPENING_SHARE)}
      `, [checked as string[]]) as unknown as { slug: string }[];
    });
    return rows.map((r) => r.slug);
  } catch (e) {
    console.error("seo noindex", e);
    return null;
  }
}

async function loadNoindexCategorySlugs(): Promise<string[]> {
  const slugs = await listNoindexCategorySlugs();
  if (!slugs) throw new Error("indexing gate query failed");
  return slugs;
}

// Daily cache. A failure throws so it is not stored as "index everything".
// v2: the list now covers hand-written slugs only.
export const getNoindexCategorySlugs = unstable_cache(loadNoindexCategorySlugs, ["seo-noindex-v2"], { revalidate: 86400 });

export async function categoryOpeningShare(slug: string): Promise<number | null> {
  if (!SLUG.test(slug)) return null;
  const q = db();
  if (!q) return null;
  try {
    // The slug is the one bound parameter ($1); SLUG has already checked it.
    const rows = (await q.unsafe(`
      select count(*) filter (where n > 1)::float / nullif(count(*), 0) as share
      from (
        select count(*) over (partition by opening) as n
        from (
          select ${OPENING} as opening
          from (
            ${first25Bodies("$1")}
          ) p
        ) openings
        where opening is not null and opening <> ''
      ) marked
    `, [slug])) as unknown as { share: number | null }[];
    const share = rows[0]?.share;
    return share == null ? 0 : Number(share);
  } catch (e) {
    console.error("seo opening share", e);
    return null;
  }
}

export const getCategoryOpeningShare = unstable_cache(
  (slug: string) => categoryOpeningShare(slug),
  ["seo-opening-share-v1"],
  { revalidate: 86400 },
);

export async function promptStatsUpdatedAt(): Promise<string | null> {
  const q = db();
  if (!q) return null;
  try {
    const rows = await q<{ updated_at: Date | string }[]>`select updated_at from prompt_stats where id = 1`;
    const value = rows[0]?.updated_at;
    if (!value) return null;
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  } catch (e) {
    console.error("seo stats updated", e);
    return null;
  }
}

export async function readGroup(slug: string): Promise<SeoGroup | null> {
  if (!SLUG.test(slug)) return null;
  const q = db();
  if (!q) return null;
  const vis = visibleOnly(q, "c", await hiddenColumnAvailable(q));
  try {
    const rows = await q<{ slug: string; name: string; emoji: string; blurb: string; categories: number }[]>`
      select g.slug, g.name, g.emoji, g.blurb,
        count(c.slug) filter (
          where c.prompt_count >= ${COMPLETE_PROMPT_COUNT} and c.free_count >= ${COMPLETE_FREE_COUNT} ${vis}
        )::int as categories
      from prompt_categories g
      left join prompt_categories c on c.parent_slug = g.slug
      where g.parent_slug is null and g.slug = ${slug}
      group by g.slug, g.name, g.emoji, g.blurb
    `;
    const row = rows[0];
    if (!row || row.categories < 1) return null;
    return row;
  } catch (e) {
    console.error("seo group", e);
    return null;
  }
}

export async function listGroupSitemap(): Promise<{ slug: string; pages: number }[] | null> {
  const q = db();
  if (!q) return null;
  const vis = visibleOnly(q, "c", await hiddenColumnAvailable(q));
  try {
    const rows = await q<{ slug: string; categories: number }[]>`
      select g.slug,
        count(c.slug) filter (
          where c.prompt_count >= ${COMPLETE_PROMPT_COUNT} and c.free_count >= ${COMPLETE_FREE_COUNT} ${vis}
        )::int as categories
      from prompt_categories g
      left join prompt_categories c on c.parent_slug = g.slug
      where g.parent_slug is null
      group by g.slug, g.sort_order
      order by g.sort_order, g.slug
    `;
    return rows.filter((r) => r.categories > 0).map((r) => ({ slug: r.slug, pages: Math.ceil(r.categories / GROUP_PAGE_SIZE) }));
  } catch (e) {
    console.error("seo group sitemap", e);
    return null;
  }
}

export const getGroupSitemap = unstable_cache(listGroupSitemap, ["seo-group-sitemap-v1"], { revalidate: 86400 });

export async function listGroupCategories(group: string, page: number): Promise<SeoCategoryCard[] | null> {
  if (!SLUG.test(group) || !Number.isInteger(page) || page < 1) return null;
  const q = db();
  if (!q) return null;
  const offset = (page - 1) * GROUP_PAGE_SIZE;
  const vis = visibleOnly(q, "c", await hiddenColumnAvailable(q));
  try {
    return await q<SeoCategoryCard[]>`
      select c.slug, c.name, c.emoji, c.blurb, c.caption,
        c.prompt_count as "freeCount", c.prompt_count as "promptCount",
        g.name as "groupName"
      from prompt_categories c
      join prompt_categories g on g.slug = c.parent_slug
      where c.parent_slug = ${group}
        and c.prompt_count >= ${COMPLETE_PROMPT_COUNT}
        and c.free_count >= ${COMPLETE_FREE_COUNT} ${vis}
      order by c.slug
      limit ${GROUP_PAGE_SIZE}
      offset ${offset}
    `;
  } catch (e) {
    console.error("seo group page", e);
    return null;
  }
}

export type RelatedCategory = { slug: string; name: string; emoji: string };

export async function relatedCategories(group: string, slug: string): Promise<RelatedCategory[]> {
  if (!SLUG.test(group) || !SLUG.test(slug)) return [];
  const q = db();
  if (!q) return [];
  const vis = visibleOnly(q, "prompt_categories", await hiddenColumnAvailable(q));
  try {
    const rows = await q<RelatedCategory[]>`
      (
        select slug, name, emoji from prompt_categories
        where parent_slug = ${group} and slug > ${slug}
          and prompt_count >= ${COMPLETE_PROMPT_COUNT} and free_count >= ${COMPLETE_FREE_COUNT} ${vis}
        order by slug
        limit 4
      )
      union all
      (
        select slug, name, emoji from prompt_categories
        where parent_slug = ${group} and slug < ${slug}
          and prompt_count >= ${COMPLETE_PROMPT_COUNT} and free_count >= ${COMPLETE_FREE_COUNT} ${vis}
        order by slug desc
        limit 4
      )
    `;
    return rows;
  } catch (e) {
    console.error("seo related", e);
    return [];
  }
}

export const getRelatedCategories = unstable_cache(
  (group: string, slug: string) => relatedCategories(group, slug),
  ["seo-related-v1"],
  { revalidate: 86400 },
);

async function categoriesBySlugs(slugs: string[]): Promise<SeoCategoryCard[]> {
  const wanted = slugs.filter((s) => SLUG.test(s));
  if (!wanted.length) return [];
  const q = db();
  if (!q) return [];
  const vis = visibleOnly(q, "c", await hiddenColumnAvailable(q));
  const rows = await q<SeoCategoryCard[]>`
    select c.slug, c.name, c.emoji, c.blurb, c.caption,
      c.prompt_count as "freeCount", c.prompt_count as "promptCount",
      coalesce(g.name, '') as "groupName"
    from prompt_categories c
    left join prompt_categories g on g.slug = c.parent_slug
    where c.slug = any(${wanted})
      and c.parent_slug is not null
      and c.prompt_count >= ${COMPLETE_PROMPT_COUNT}
      and c.free_count >= ${COMPLETE_FREE_COUNT} ${vis}
  `;
  const bySlug = new Map(rows.map((r) => [r.slug, r]));
  return wanted.map((s) => bySlug.get(s)).filter((r): r is SeoCategoryCard => Boolean(r));
}

async function topGroupCategorySlugs(): Promise<string[]> {
  const q = db();
  if (!q) return [];
  const vis = visibleOnly(q, "c", await hiddenColumnAvailable(q));
  const visPlain = visibleOnly(q, "prompt_categories", await hiddenColumnAvailable(q));
  const rows = await q<{ slug: string }[]>`
    with top_groups as (
      select g.slug
      from prompt_categories g
      join prompt_categories c on c.parent_slug = g.slug
      where g.parent_slug is null
        and c.prompt_count >= ${COMPLETE_PROMPT_COUNT}
        and c.free_count >= ${COMPLETE_FREE_COUNT} ${vis}
      group by g.slug, g.sort_order
      order by count(*) desc, g.sort_order
      limit 12
    )
    select picked.slug from top_groups tg
    join lateral (
      select slug from prompt_categories
      where parent_slug = tg.slug
        and prompt_count >= ${COMPLETE_PROMPT_COUNT}
        and free_count >= ${COMPLETE_FREE_COUNT} ${visPlain}
      order by slug
      limit 4
    ) picked on true
  `;
  return rows.map((r) => r.slug);
}

export type PublishedCollection = {
  slug: string;
  categories: SeoCategoryCard[];
  freeSum: number;
};

async function loadPublishedCollections(): Promise<PublishedCollection[]> {
  if (!db()) return [];
  try {
    const generated = await topGroupCategorySlugs();
    const seeds = COLLECTIONS.map((c) => ({ def: c, slugs: c.generated === "top-groups" ? generated : c.categorySlugs }));
    const all = [...new Set(seeds.flatMap((s) => s.slugs))];
    const found = await categoriesBySlugs(all);
    const bySlug = new Map(found.map((c) => [c.slug, c]));
    const out: PublishedCollection[] = [];
    for (const seed of seeds) {
      const categories = seed.slugs.map((s) => bySlug.get(s)).filter((c): c is SeoCategoryCard => Boolean(c));
      if (categories.length < MIN_COLLECTION_CATEGORIES) continue;
      out.push({
        slug: seed.def.slug,
        categories,
        freeSum: categories.reduce((n, c) => n + Number(c.freeCount), 0),
      });
    }
    return out;
  } catch (e) {
    console.error("seo collections", e);
    return [];
  }
}

export const getPublishedCollections = unstable_cache(loadPublishedCollections, ["seo-collections-v1"], { revalidate: 86400 });

export function collectionDef(slug: string): CollectionDef | undefined {
  return COLLECTIONS.find((c) => c.slug === slug);
}

const cachedPopularCards = unstable_cache(
  (slugs: string[]) => categoriesBySlugs(slugs),
  ["seo-popular-cards-v1"],
  { revalidate: 86400 },
);

/**
 * Cards for the priority categories, in the order given. A category that is
 * no longer complete is dropped. A failed read returns [] (and is not cached),
 * so the homepage section and hub page simply hide themselves.
 */
export async function getPopularCategoryCards(slugs: readonly string[]): Promise<SeoCategoryCard[]> {
  if (!slugs.length) return [];
  try {
    return await cachedPopularCards([...slugs]);
  } catch (e) {
    console.error("seo popular category cards", e);
    return [];
  }
}
