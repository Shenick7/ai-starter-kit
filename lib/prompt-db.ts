import type postgres from "postgres";
import type { Prompt } from "./prompt-types";
import { PROMPT_CATEGORIES } from "./prompt-categories";
import { decodeCursor, encodeCursor } from "./prompt-cursor";

type Sql = ReturnType<typeof postgres>;

export const PROMPT_PAGE_SIZE = 25;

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
        where category = ${category} and is_free
          and (sort_key, id) > (${decoded!.k!}, ${decoded!.i!}::bigint)
        order by sort_key, id
        limit ${limit + 1}
      `
    : await sql<Row[]>`
        select ${sql.unsafe(COLS)} from prompts
        where category = ${category} and is_free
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
    where category = ${category} and is_free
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
  const batches: Row[][] = [];
  if (tsquery) {
    batches.push(await sql<Row[]>`
      select ${sql.unsafe(COLS)} from prompts
      where is_free and search_vector @@ to_tsquery('simple', ${tsquery}) ${bound}
      order by id ${direction}
      limit ${take}
    `);
  }
  if (useTitle) {
    batches.push(await sql<Row[]>`
      select ${sql.unsafe(COLS)} from prompts
      where is_free and title ilike ${likeContains(q)} escape '\\' ${bound}
      order by id ${direction}
      limit ${take}
    `);
  }
  if (slugs.length) {
    batches.push(await sql<Row[]>`
      select ${sql.unsafe(COLS)} from prompts
      where is_free and category = any(${slugs}) ${bound}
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

export async function previewTitles(sql: Sql, category: string, n = 5): Promise<string[]> {
  const rows = await sql<{ title: string }[]>`
    select title from prompts
    where category = ${category} and is_free = false
    order by sort_key, id
    limit ${n}
  `;
  return rows.map((r) => r.title);
}

export async function readPromptStats(sql: Sql): Promise<{ total: number; free: number } | null> {
  const rows = await sql<{ total: string; free: string }[]>`
    select total_count::text as total, free_count::text as free from prompt_stats where id = 1
  `;
  if (!rows.length) return null;
  return { total: Number(rows[0].total), free: Number(rows[0].free) };
}
