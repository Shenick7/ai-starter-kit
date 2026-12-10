import type postgres from "postgres";
import type { Prompt } from "./prompt-types";
import { PROMPT_CATEGORIES } from "./prompt-categories";
import { decodeCursor, encodeCursor } from "./prompt-cursor";
import { isUndefinedColumn } from "./db-errors";

type Sql = ReturnType<typeof postgres>;

export const PROMPT_PAGE_SIZE = 25;

// A category is public only once it is complete: all 1,025 prompts
// (25 free + 1,000 paid). Rows below that are still ingesting and must
// not appear anywhere on the public site. Completeness is judged on the
// cached prompt_count / free_count columns of prompt_categories, so hot
// pages never need a per-category live count. The ingest path is
// unaffected: a registered-but-incomplete category still accepts batches.
export const COMPLETE_PROMPT_COUNT = 1025;
export const COMPLETE_FREE_COUNT = 25;

export function isCompleteCategory(c: { promptCount: number; freeCount: number }): boolean {
  return c.promptCount >= COMPLETE_PROMPT_COUNT && c.freeCount >= COMPLETE_FREE_COUNT;
}

export type PromptPage = {
  prompts: Prompt[];
  nextCursor: string | null;
  hasPrev: boolean;
  prevCursor: string | null;
  failed?: boolean;
};

type Row = {
  id: string | number;
  public_id: string;
  category: string;
  title: string;
  body: string;
  use_case: string | null;
  sort_key: number;
};

function toPrompt(row: Row): Prompt {
  return {
    id: row.public_id,
    title: row.title,
    category: row.category,
    text: row.body,
    useCase: row.use_case || undefined,
  };
}

function idOf(row: Row): string {
  return String(row.id);
}

// Words only, so the string is safe to hand to to_tsquery. "diwali poster"
// becomes "diwali:* & poster:*", which matches word prefixes and stays on
// the GIN index.
export function toPrefixTsquery(q: string): string | null {
  const parts = q.toLowerCase().match(/[a-z0-9]+/g);
  if (!parts?.length) return null;
  return parts.slice(0, 8).map((part) => `${part}:*`).join(" & ");
}

export function likeContains(q: string): string {
  return `%${q.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`;
}

function matchingCategorySlugs(q: string): string[] {
  const n = q.toLowerCase();
  return PROMPT_CATEGORIES.filter(
    (c) => c.label.toLowerCase().includes(n) || c.slug.includes(n),
  ).map((c) => c.slug);
}

const COLS = "id, public_id, category, title, body, use_case, sort_key";

export async function listCategoryPage(
  sql: Sql,
  category: string,
  cursor: string | null,
  limit = PROMPT_PAGE_SIZE,
): Promise<PromptPage> {
  const decoded = decodeCursor(cursor);
  const after = decoded?.i && decoded.k !== undefined;
  const rows = after
    ? await sql<Row[]>`
        select ${sql.unsafe(COLS)} from prompts
        where category = ${category} and is_free and not retired
          and (sort_key, id) > (${decoded!.k!}, ${decoded!.i!}::bigint)
        order by sort_key, id
        limit ${limit + 1}
      `
    : await sql<Row[]>`
        select ${sql.unsafe(COLS)} from prompts
        where category = ${category} and is_free and not retired
        order by sort_key, id
        limit ${limit + 1}
      `;
  const hasNext = rows.length > limit;
  const page = hasNext ? rows.slice(0, limit) : rows;
  const nextCursor = hasNext
    ? encodeCursor({ k: page[page.length - 1].sort_key, i: idOf(page[page.length - 1]) })
    : null;
  if (!after || page.length === 0) {
    return { prompts: page.map(toPrompt), nextCursor, hasPrev: false, prevCursor: null };
  }
  const first = page[0];
  const prev = await sql<Row[]>`
    select id, sort_key from prompts
    where category = ${category} and is_free and not retired
      and (sort_key, id) < (${first.sort_key}, ${first.id}::bigint)
    order by sort_key desc, id desc
    limit ${limit + 1}
  `;
  if (prev.length === 0) {
    return { prompts: page.map(toPrompt), nextCursor, hasPrev: false, prevCursor: null };
  }
  const prevCursor = prev.length <= limit ? null : encodeCursor({ k: prev[limit].sort_key, i: idOf(prev[limit]) });
  return { prompts: page.map(toPrompt), nextCursor, hasPrev: true, prevCursor };
}

function cmpId(a: string, b: string): number {
  if (a.length !== b.length) return a.length - b.length;
  return a < b ? -1 : a > b ? 1 : 0;
}

// The next N rows of a union are contained in the next N rows of each branch,
// so each indexed query can stop at limit+1 and the merge is still exact.
async function searchBranches(
  sql: Sql,
  q: string,
  opts: { trigram: boolean; limit: number; afterId?: string; beforeId?: string },
): Promise<Row[]> {
  const tsquery = toPrefixTsquery(q);
  const slugs = matchingCategorySlugs(q);
  const useTitle = opts.trigram && q.length >= 3;
  const bound = opts.beforeId
    ? sql`and id < ${opts.beforeId}::bigint`
    : opts.afterId
      ? sql`and id > ${opts.afterId}::bigint`
      : sql``;
  const direction = opts.beforeId ? sql`desc` : sql`asc`;
  const take = opts.limit + 1;
  // Prompt search must not surface an incomplete category either: only
  // prompts from complete categories are searchable on the public site.
  const complete = sql`category in (select slug from prompt_categories where parent_slug is not null and prompt_count >= ${COMPLETE_PROMPT_COUNT} and free_count >= ${COMPLETE_FREE_COUNT})`;
  const batches: Row[][] = [];
  if (tsquery) {
    batches.push(await sql<Row[]>`
      select ${sql.unsafe(COLS)} from prompts
      where is_free and not retired and ${complete} and search_vector @@ to_tsquery('simple', ${tsquery}) ${bound}
      order by id ${direction}
      limit ${take}
    `);
  }
  if (useTitle) {
    batches.push(await sql<Row[]>`
      select ${sql.unsafe(COLS)} from prompts
      where is_free and not retired and ${complete} and title ilike ${likeContains(q)} escape '\\' ${bound}
      order by id ${direction}
      limit ${take}
    `);
  }
  if (slugs.length) {
    batches.push(await sql<Row[]>`
      select ${sql.unsafe(COLS)} from prompts
      where is_free and not retired and ${complete} and category = any(${slugs}) ${bound}
      order by id ${direction}
      limit ${take}
    `);
  }
  const byId = new Map<string, Row>();
  for (const batch of batches) for (const row of batch) byId.set(idOf(row), row);
  return [...byId.values()].sort((a, b) => {
    const c = cmpId(idOf(a), idOf(b));
    return opts.beforeId ? -c : c;
  });
}

export async function searchPromptPage(
  sql: Sql,
  query: string,
  cursor: string | null,
  opts: { trigram: boolean; limit?: number },
): Promise<PromptPage> {
  const limit = opts.limit ?? PROMPT_PAGE_SIZE;
  const q = query.trim().slice(0, 80);
  const afterId = decodeCursor(cursor)?.i;
  const rows = await searchBranches(sql, q, { trigram: opts.trigram, limit, afterId });
  const hasNext = rows.length > limit;
  const page = hasNext ? rows.slice(0, limit) : rows;
  const nextCursor = hasNext ? encodeCursor({ i: idOf(page[page.length - 1]) }) : null;
  if (!afterId || page.length === 0) {
    return { prompts: page.map(toPrompt), nextCursor, hasPrev: false, prevCursor: null };
  }
  const prev = await searchBranches(sql, q, { trigram: opts.trigram, limit, beforeId: idOf(page[0]) });
  if (prev.length === 0) {
    return { prompts: page.map(toPrompt), nextCursor, hasPrev: false, prevCursor: null };
  }
  const prevCursor = prev.length <= limit ? null : encodeCursor({ i: idOf(prev[limit]) });
  return { prompts: page.map(toPrompt), nextCursor, hasPrev: true, prevCursor };
}

// Paid previews. The WHERE matches prompts_paid_preview_idx
// (category, sort_key, id) WHERE is_free = false AND retired = false,
// so LIMIT stops after a few index entries. See scripts/migrate-public-reads.sql.
export async function previewTitles(sql: Sql, category: string, n = 5): Promise<string[]> {
  const rows = await sql<{ title: string }[]>`
    select title from prompts
    where category = ${category} and is_free = false and retired = false
    order by sort_key, id
    limit ${n}
  `;
  return rows.map((r) => r.title);
}

export async function previewSamples(sql: Sql, category: string, n = 3): Promise<{ title: string; text: string }[]> {
  const rows = await sql<{ title: string; body: string }[]>`
    select title, body from prompts
    where category = ${category} and is_free = false and retired = false
      and sort_key >= 31
    order by sort_key, id
    limit ${n}
  `;
  return rows.map((r) => ({ title: r.title, text: r.body }));
}

export type StoredCategoryPreview = {
  titles: string[] | null;
  samples: unknown;
};

// Primary-key read of the denormalized preview columns. Throws 42703
// until scripts/migrate-public-reads.sql has added them. NULL columns
// mean the backfill has not filled this category yet.
export async function readStoredCategoryPreview(sql: Sql, category: string): Promise<StoredCategoryPreview | null> {
  const rows = await sql<StoredCategoryPreview[]>`
    select preview_titles as titles, preview_samples as samples
    from prompt_categories
    where slug = ${category} and parent_slug is not null
    limit 1
  `;
  return rows[0] ?? null;
}

export async function readPromptStats(sql: Sql): Promise<{ total: number; free: number; updatedAt: Date | null } | null> {
  const rows = await sql<{ total: string; free: string; updatedAt: Date | string | null }[]>`
    select total_count::text as total, free_count::text as free, updated_at as "updatedAt" from prompt_stats where id = 1
  `;
  if (!rows.length) return null;
  const updatedAt = rows[0].updatedAt;
  return {
    total: Number(rows[0].total),
    free: Number(rows[0].free),
    updatedAt: updatedAt instanceof Date ? updatedAt : updatedAt ? new Date(updatedAt) : null,
  };
}

/**
 * How many prompts have been retired. Read-only.
 * There is no index on `retired`, so this is capped: a timeout or any other
 * error returns null. Null is unknown — it is not a count of zero.
 */
export async function countRetiredPrompts(sql: Sql): Promise<number | null> {
  try {
    const rows = await sql.begin(async (tx) => {
      await tx.unsafe("set local statement_timeout = '5s'");
      return await tx<{ n: number }[]>`select count(*)::int as n from prompts where retired`;
    });
    const n = Number(rows[0]?.n);
    return Number.isFinite(n) ? n : null;
  } catch (e) {
    console.error("retired count", e);
    return null;
  }
}

/**
 * Categories that hold at least one live prompt.
 * Read from prompt_categories.prompt_count — the same cached per-category
 * count of non-retired prompts that is summed into prompt_stats.total_count
 * and filtered for the complete-category count. A child row with
 * prompt_count > 0 is a category the public total already includes.
 * This does not scan the prompts table. Read-only, capped at 5s.
 * Null is unknown, not zero.
 */
export async function countCategoriesWithLivePrompts(sql: Sql): Promise<number | null> {
  try {
    const rows = await sql.begin(async (tx) => {
      await tx.unsafe("set local statement_timeout = '5s'");
      return await tx<{ n: number }[]>`
        select count(*)::int as n from prompt_categories
        where parent_slug is not null and prompt_count > 0
      `;
    });
    const n = Number(rows[0]?.n);
    return Number.isFinite(n) ? n : null;
  } catch (e) {
    console.error("live category count", e);
    return null;
  }
}

export type DbGroup = { slug: string; name: string; emoji: string; blurb: string; categories: number; prompts: number };
export type DbCategory = {
  slug: string; name: string; emoji: string; blurb: string; caption: string | null;
  promptCount: number; freeCount: number; groupSlug: string; groupName: string;
};

const CATEGORY_PAGE = 24;

export async function countChildCategories(sql: Sql): Promise<number> {
  const [row] = await sql<{ n: number }[]>`select count(*)::int as n from prompt_categories where parent_slug is not null`;
  return Number(row?.n || 0);
}

/** Complete child categories only — the public category count. */
export async function countCompleteChildCategories(sql: Sql): Promise<number> {
  const [row] = await sql<{ n: number }[]>`select count(*)::int as n from prompt_categories where parent_slug is not null and prompt_count >= ${COMPLETE_PROMPT_COUNT} and free_count >= ${COMPLETE_FREE_COUNT}`;
  return Number(row?.n || 0);
}

export async function listGroups(sql: Sql): Promise<DbGroup[]> {
  const rows = await sql<{ slug: string; name: string; emoji: string; blurb: string; categories: number; prompts: string }[]>`
    select g.slug, g.name, g.emoji, g.blurb,
      count(c.slug) filter (where c.prompt_count >= ${COMPLETE_PROMPT_COUNT} and c.free_count >= ${COMPLETE_FREE_COUNT})::int as categories,
      coalesce(sum(c.prompt_count) filter (where c.prompt_count >= ${COMPLETE_PROMPT_COUNT} and c.free_count >= ${COMPLETE_FREE_COUNT}), 0)::text as prompts
    from prompt_categories g
    left join prompt_categories c on c.parent_slug = g.slug
    where g.parent_slug is null
    group by g.slug, g.name, g.emoji, g.blurb, g.sort_order
    order by g.sort_order, g.name
  `;
  return rows.map((r) => ({ ...r, prompts: Number(r.prompts) }));
}

export async function listChildCategories(sql: Sql, group: string, cursor: string | null, limit = CATEGORY_PAGE): Promise<{ categories: DbCategory[]; nextCursor: string | null }> {
  const after = cursor && /^[a-z0-9-]{1,80}$/.test(cursor) ? cursor : null;
  const rows = after
    ? await sql<DbCategory[]>`
        select c.slug, c.name, c.emoji, c.blurb, c.caption,
          c.prompt_count as "promptCount", c.free_count as "freeCount",
          c.parent_slug as "groupSlug", g.name as "groupName"
        from prompt_categories c
        join prompt_categories g on g.slug = c.parent_slug
        where c.parent_slug = ${group} and c.slug > ${after}
          and c.prompt_count >= ${COMPLETE_PROMPT_COUNT} and c.free_count >= ${COMPLETE_FREE_COUNT}
        order by c.slug
        limit ${limit + 1}
      `
    : await sql<DbCategory[]>`
        select c.slug, c.name, c.emoji, c.blurb, c.caption,
          c.prompt_count as "promptCount", c.free_count as "freeCount",
          c.parent_slug as "groupSlug", g.name as "groupName"
        from prompt_categories c
        join prompt_categories g on g.slug = c.parent_slug
        where c.parent_slug = ${group}
          and c.prompt_count >= ${COMPLETE_PROMPT_COUNT} and c.free_count >= ${COMPLETE_FREE_COUNT}
        order by c.slug
        limit ${limit + 1}
      `;
  const hasNext = rows.length > limit;
  const page = hasNext ? rows.slice(0, limit) : rows;
  return { categories: page, nextCursor: hasNext ? page[page.length - 1].slug : null };
}

export async function searchCategories(sql: Sql, query: string, limit = 12): Promise<DbCategory[]> {
  const q = query.trim().slice(0, 80);
  const ts = toPrefixTsquery(q);
  if (!ts) return [];
  return sql<DbCategory[]>`
    select c.slug, c.name, c.emoji, c.blurb, c.caption,
      c.prompt_count as "promptCount", c.free_count as "freeCount",
      c.parent_slug as "groupSlug", coalesce(g.name, '') as "groupName"
    from prompt_categories c
    left join prompt_categories g on g.slug = c.parent_slug
    where c.parent_slug is not null
      and c.prompt_count >= ${COMPLETE_PROMPT_COUNT} and c.free_count >= ${COMPLETE_FREE_COUNT}
      and (
        c.search_vector @@ to_tsquery('simple', ${ts})
        or c.name ilike ${likeContains(q)} escape '\\'
      )
    order by c.name
    limit ${limit}
  `;
}

export async function readCategory(sql: Sql, slug: string): Promise<DbCategory | null> {
  // Incomplete categories read as missing: the single category page
  // 404s for them instead of rendering their partial prompts.
  const rows = await sql<DbCategory[]>`
    select c.slug, c.name, c.emoji, c.blurb, c.caption,
      c.prompt_count as "promptCount", c.free_count as "freeCount",
      c.parent_slug as "groupSlug", coalesce(g.name, '') as "groupName"
    from prompt_categories c
    left join prompt_categories g on g.slug = c.parent_slug
    where c.slug = ${slug} and c.parent_slug is not null
      and c.prompt_count >= ${COMPLETE_PROMPT_COUNT} and c.free_count >= ${COMPLETE_FREE_COUNT}
    limit 1
  `;
  return rows[0] || null;
}

export type CategorySitemapEntry = { slug: string; lastmod: Date | null };

// Complete categories, plus last_prompt_at when the manual migration has
// added it. That column is not on production yet. A missing column must
// not fall through to max(created_at) over prompts: that scan is the
// ~23s sitemap query. A null lastmod means "no date", and the URL stays.
export async function categorySitemapSlugs(sql: Sql, offset: number, limit: number): Promise<CategorySitemapEntry[]> {
  try {
    return await sql<{ slug: string; lastmod: Date | null }[]>`
      select slug, last_prompt_at as lastmod
      from prompt_categories
      where parent_slug is not null
        and prompt_count >= ${COMPLETE_PROMPT_COUNT} and free_count >= ${COMPLETE_FREE_COUNT}
      order by slug
      offset ${offset}
      limit ${limit}
    `;
  } catch (e) {
    if (!isUndefinedColumn(e)) throw e;
    return sql<{ slug: string; lastmod: Date | null }[]>`
      select slug, null::timestamptz as lastmod
      from prompt_categories
      where parent_slug is not null
        and prompt_count >= ${COMPLETE_PROMPT_COUNT} and free_count >= ${COMPLETE_FREE_COUNT}
      order by slug
      offset ${offset}
      limit ${limit}
    `;
  }
}
