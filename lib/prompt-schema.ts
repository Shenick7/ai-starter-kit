import type postgres from "postgres";

type Sql = ReturnType<typeof postgres>;

// Tables and indexes for the prompt library. Safe to run more than once.
// Search uses a generated tsvector (word and prefix match) plus an optional
// pg_trgm index on the title for short substrings. A category page reads
// one category's rows through (category, is_free, sort_key, id) and returns
// 50 at a time, so the page does not scan the table or ship every prompt.
export const STATEMENTS = [
  `create table if not exists prompts (
    id bigint generated always as identity primary key,
    public_id text not null unique,
    category text not null,
    title text not null,
    body text not null,
    use_case text,
    is_free boolean not null default false,
    sort_key integer not null,
    search_vector tsvector generated always as (
      to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(body, ''))
    ) stored
  )`,
  `create index if not exists prompts_category_sort_idx on prompts (category, is_free, sort_key, id)`,
  `create index if not exists prompts_search_idx on prompts using gin (search_vector)`,
  `create table if not exists prompt_stats (
    id smallint primary key default 1 check (id = 1),
    total_count bigint not null,
    free_count bigint not null,
    updated_at timestamptz not null default now()
  )`,
  `create table if not exists prompt_categories (
    slug text primary key,
    name text not null,
    parent_slug text,
    emoji text not null default '',
    blurb text not null default '',
    caption text,
    prompt_count integer not null default 0,
    free_count integer not null default 0,
    sort_order integer not null default 0,
    search_vector tsvector generated always as (
      to_tsvector('simple', name || ' ' || coalesce(blurb, ''))
    ) stored
  )`,
  `create index if not exists prompt_categories_parent_name_idx on prompt_categories (parent_slug, name, slug)`,
  `create index if not exists prompt_categories_parent_slug_idx on prompt_categories (parent_slug, slug)`,
  `create index if not exists prompt_categories_search_idx on prompt_categories using gin (search_vector)`,
  // Reversible category hide (Mission 10.5M): additive, null = visible.
  // Clearing hidden_at restores the category; no rows are touched.
  `alter table prompt_categories add column if not exists hidden_at timestamptz`,
  `alter table prompt_categories add column if not exists hidden_reason text`,
  `create index if not exists prompt_categories_hidden_idx on prompt_categories (slug) where hidden_at is not null`,
];

const TRIGRAM_STATEMENTS = [
  "create extension if not exists pg_trgm",
  "create index if not exists prompts_title_trgm_idx on prompts using gin (title gin_trgm_ops) where is_free",
  "create index if not exists prompt_categories_name_trgm_idx on prompt_categories using gin (name gin_trgm_ops)",
];

/** The table, index or extension a "create ... if not exists <name>" statement makes. */
export function createdObjectName(statement: string): string | null {
  // "alter table t add column if not exists c" names the column as "t.c":
  // ALTER TABLE takes an ACCESS EXCLUSIVE lock before it checks the column,
  // so it must be skipped once the column is there, like an index.
  const column = statement.match(/alter table\s+([a-z_][a-z0-9_]*)\s+add column if not exists\s+([a-z_][a-z0-9_]*)/i);
  if (column) return `${column[1]}.${column[2]}`;
  return statement.match(/if not exists\s+([a-z_][a-z0-9_]*)/i)?.[1] ?? null;
}

/**
 * Statements whose object is not there yet. "create index if not exists"
 * takes a SHARE lock on the table before it checks whether the index
 * exists, so on every cold start it waits behind a VACUUM or any other
 * SHARE UPDATE EXCLUSIVE lock, and the request hangs. Reading the catalog
 * takes no table lock, so existing objects are skipped without waiting.
 */
export function missingStatements(statements: string[], existing: Set<string>): string[] {
  return statements.filter((s) => {
    const name = createdObjectName(s);
    return !name || !existing.has(name.toLowerCase());
  });
}

async function existingObjects(sql: Sql, statements: string[]): Promise<Set<string>> {
  const names = statements.map(createdObjectName).filter((n): n is string => Boolean(n)).map((n) => n.toLowerCase());
  const rows = await sql<{ name: string }[]>`
    select c.relname as name from pg_class c
    where c.relname = any(${names}) and c.relnamespace = to_regnamespace(current_schema())
    union all
    select extname as name from pg_extension where extname = any(${names})
    union all
    select table_name || '.' || column_name as name from information_schema.columns
    where table_schema = current_schema() and (table_name || '.' || column_name) = any(${names})
  `;
  return new Set(rows.map((r) => r.name));
}

export async function applyPromptSchema(sql: Sql): Promise<{ trigram: boolean }> {
  const existing = await existingObjects(sql, [...STATEMENTS, ...TRIGRAM_STATEMENTS]);
  for (const statement of missingStatements(STATEMENTS, existing)) await sql.unsafe(statement);
  let trigram = false;
  try {
    for (const statement of missingStatements(TRIGRAM_STATEMENTS, existing)) await sql.unsafe(statement);
    trigram = true;
  } catch (e) {
    console.error("pg_trgm unavailable; title substring search will use full-text only", e);
  }
  return { trigram };
}

export async function refreshPromptStats(sql: Sql): Promise<{ total: number; free: number }> {
  const [row] = await sql<{ total: string; free: string }[]>`
    insert into prompt_stats (id, total_count, free_count)
    select 1, count(*), count(*) filter (where is_free) from prompts where not retired
    on conflict (id) do update set
      total_count = excluded.total_count,
      free_count = excluded.free_count,
      updated_at = now()
    returning total_count::text as total, free_count::text as free
  `;
  return { total: Number(row?.total || 0), free: Number(row?.free || 0) };
}

// One grouped update. Not run on page views.
export async function refreshCategoryCounts(sql: Sql): Promise<void> {
  await sql`
    update prompt_categories c set
      prompt_count = coalesce(s.n, 0),
      free_count = coalesce(s.f, 0)
    from (
      select category, count(*)::int as n, count(*) filter (where is_free)::int as f
      from prompts where not retired group by category
    ) s
    where c.parent_slug is not null and c.slug = s.category
  `;
}

// Refresh the cached prompt_stats totals from the per-category counts,
// at most once every 10 minutes (Issue #15 comment 7473696039). The
// public site reads the cached totals, so without this a finished
// category stayed invisible until a manual stats refresh. This is cheap
// (it sums ~7k small category rows, not the ~7M prompt rows — the full
// refreshPromptStats scan takes ~40s and must never run inside the 60s
// ingest cron) and exact, because processBatch keeps each category's
// cached counts fresh. Returns true when the totals were actually
// updated. The full refreshPromptStats remains the periodic corrector
// (e.g. after retirements).
export async function refreshPromptStatsIfStale(sql: Sql): Promise<boolean> {
  const rows = await sql<{ id: number }[]>`
    insert into prompt_stats (id, total_count, free_count)
    select 1, coalesce(sum(prompt_count), 0), coalesce(sum(free_count), 0)
    from prompt_categories where parent_slug is not null
    having not exists (
      select 1 from prompt_stats where id = 1
        and updated_at >= now() - interval '10 minutes'
    )
    on conflict (id) do update set
      total_count = excluded.total_count,
      free_count = excluded.free_count,
      updated_at = now()
    where prompt_stats.updated_at < now() - interval '10 minutes'
    returning id
  `;
  return rows.length > 0;
}
