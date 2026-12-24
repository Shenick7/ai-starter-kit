import type postgres from "postgres";
import type { Prompt } from "./prompt-types";
import { PROMPT_CATEGORIES } from "./prompt-categories";
import { decodeCursor, encodeCursor } from "./prompt-cursor";
import { isUndefinedColumn } from "./db-errors";
import { NO_HIDDEN, type HiddenCategoryStats } from "./category-hide";
import { PROMPT_PAGE_SIZE, categoryPageOffset } from "./prompt-paging";
import { searchQueryForDb, searchTermForms } from "./search-query";

type Sql = ReturnType<typeof postgres>;

export { PROMPT_PAGE_SIZE };

// A category is public only once it is complete: all 1,025 prompts,
// all free since 21 Dec 2026. COMPLETE_FREE_COUNT stays as the legacy
// completeness floor on the cached free_count column (existing rows
// carry 25, new ingest carries 1,025; both pass). Rows below that are
// still ingesting and must
// not appear anywhere on the public site. Completeness is judged on the
// cached prompt_count / free_count columns of prompt_categories, so hot
// pages never need a per-category live count. The ingest path is
// unaffected: a registered-but-incomplete category still accepts batches.
export const COMPLETE_PROMPT_COUNT = 1025;
export const COMPLETE_FREE_COUNT = 25;

export function isCompleteCategory(c: { promptCount: number; freeCount: number }): boolean {
  return c.promptCount >= COMPLETE_PROMPT_COUNT && c.freeCount >= COMPLETE_FREE_COUNT;
}

export type SearchTiming = {
  /** walk: production's id order. fence: GIN lookup, only after the walk times out. */
  plan: "walk" | "fence";
  attempt: 1 | 2;
  ftsMs: number;
  titleMs: number;
  categoryMs: number;
};
// Reversible hide: prompt_categories.hidden_at / hidden_reason (additive,
// scripts/migrate-category-hide.sql; applyPromptSchema also adds them).
// Until the column exists nothing can be hidden, so reads fall back to
// visible. The probe is cached per process; it runs before the read, so a
// missing column never aborts the surrounding transaction with 42703.
let hiddenColumnCache: { at: number; value: boolean } | null = null;

export async function hiddenColumnAvailable(sql: Sql): Promise<boolean> {
  if (hiddenColumnCache && Date.now() - hiddenColumnCache.at < 10 * 60_000) {
    return hiddenColumnCache.value;
  }
  let value = false;
  try {
    const rows = await sql<{ ok: number }[]>`
      select 1 as ok from information_schema.columns
      where table_schema = 'public' and table_name = 'prompt_categories'
        and column_name = 'hidden_at'
    `;
    value = rows.length > 0;
  } catch {
    value = false;
  }
  hiddenColumnCache = { at: Date.now(), value };
  return value;
}

/** SQL fragment excluding hidden categories, or empty pre-migration. */
export function visibleOnly(sql: Sql, alias: string, enabled: boolean) {
  // A sql`` fragment (not a bare unsafe query): interpolating it never
  // executes it, and awaiting the probe first keeps it out of thenables.
  return enabled ? sql`${sql.unsafe(`and ${alias}.hidden_at is null`)}` : sql``;
}

/** Hidden complete categories and their cached row counts. Zeros pre-migration. */
export async function readHiddenCategoryStats(sql: Sql): Promise<HiddenCategoryStats> {
  if (!(await hiddenColumnAvailable(sql))) return NO_HIDDEN;
  const rows = await sql<{ categories: number; prompts: string; free: string }[]>`
    select count(*)::int as categories,
      coalesce(sum(prompt_count), 0)::text as prompts,
      coalesce(sum(free_count), 0)::text as free
    from prompt_categories
    where parent_slug is not null and hidden_at is not null
      and prompt_count >= ${COMPLETE_PROMPT_COUNT} and free_count >= ${COMPLETE_FREE_COUNT}
  `;
  const row = rows[0];
  if (!row) return NO_HIDDEN;
  return { categories: Number(row.categories || 0), prompts: Number(row.prompts || 0), free: Number(row.free || 0) };
}

export async function isCategoryHidden(sql: Sql, slug: string): Promise<boolean> {
  if (!(await hiddenColumnAvailable(sql))) return false;
  const rows = await sql<{ hidden: boolean }[]>`
    select hidden_at is not null as hidden from prompt_categories
    where slug = ${slug} and parent_slug is not null
    limit 1
  `;
  return rows[0]?.hidden === true;
}

export type PromptPage = {
  prompts: Prompt[];
  nextCursor: string | null;
  hasPrev: boolean;
  prevCursor: string | null;
  failed?: boolean;
  page?: number;
  /** Database time for the forward page. Present only when this request queried the database. */
  searchTiming?: SearchTiming;
  /** Numeric ids parallel to prompts. Server-side merge only. */
  rank?: string[];
};

/** Machine-readable timing for the search page. No query text. */
export function formatSearchTiming(t: SearchTiming | undefined): string | undefined {
  if (!t) return undefined;
  const db = t.ftsMs + t.titleMs + t.categoryMs;
  return `plan=${t.plan};attempt=${t.attempt};fts=${t.ftsMs};title=${t.titleMs};category=${t.categoryMs};db=${db}`;
}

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
// the GIN index. Every pass that can return the page uses this prefix, the
// same string production sends. An alternate number is a later query that
// can only add rows: (farriers:* | farrier), (taxes:* | tax). It never
// replaces the prefix. copy:* still matches copywriting. tax:* is not used,
// so taxi does not match. "notes" does not gain "note". That word is the
// verb in "note it down in my notebook". A short alternate is added only
// for a one-word query.
// The string is only letters, digits, and the operators this function
// writes, and it is always a bound parameter.
export function toPrefixTsquery(q: string): string | null {
  const parts = q.toLowerCase().match(/[a-z0-9]+/g);
  if (!parts?.length) return null;
  return parts.slice(0, 8).map((part) => `${part}:*`).join(" & ");
}

// Exact singular/plural pair for the single GIN retry. Null when no word
// has an alternate, so the retry stays on the same prefix query.
export function exactLexemeTsquery(q: string): string | null {
  const parts = q.toLowerCase().match(/[a-z0-9]+/g);
  if (!parts?.length) return null;
  const terms = parts.slice(0, 8);
  const allowShort = terms.length === 1;
  let any = false;
  const rendered = terms.map((part) => {
    if (!/^[a-z]+$/.test(part)) return `${part}:*`;
    const alt = searchTermForms(part)[1];
    if (!alt || (!allowShort && alt.length < 5)) return `${part}:*`;
    any = true;
    return `(${part}:* | ${alt})`;
  });
  return any ? rendered.join(" & ") : null;
}

// The id walk is production's plan. Give it long enough to finish when
// matches show up within a couple of seconds (a 600ms cap aborted those
// and made ordinary searches slower than production). Cut it off before
// the full 2.5s so a walk that is going to scan the table can switch to
// the GIN lookup. The fence stays inside the 2.5s cap.
export const FTS_WALK_TIMEOUT_MS = 1600;
// Id-only fence lookups on the previous preview were 15–180ms. An older
// full-body fence for nurses was about 1.2s, and bakers was 1.38s, so
// 900ms can cancel a lookup that would have returned. 1.2s covers those
// measurements. It still caps the single-word other-number addition.
export const FTS_FENCE_TIMEOUT_MS = 1200;
// The timeout retry runs the same plan again with the full 2.5s cap. It is
// a continuation: the pages the first pass read are now cached, so it only
// has to finish the rest. On 24 Dec (production, read-only) the first read
// of each failing search's GIN matches took 1.0-1.5s even on a scaled-up
// compute (interview questions 1.51s, gst invoice 1.35s, yoga 1.03s) and
// 0.05-0.3s once read. A 1.2s retry cut those first reads off, and after
// the night scale-down they take several seconds. A common word's retry
// is the id walk again, not the fence: "teachers" has 136,566 matches on
// 110,257 heap pages, so its fence can never finish, while its walk reads
// about 9,000 pages to the 51st match.
export const FTS_RETRY_TIMEOUT_MS = 2500;

export function clampStatementTimeout(ms: number): number {
  if (!Number.isInteger(ms) || ms < 200 || ms > 2500) throw new Error("statement timeout out of range");
  return ms;
}

// Time left in this attempt for the next statement. Later reads cannot
// each take the whole cap.
export function statementBudgetLeft(budgetMs: number, startedAt: number, now = Date.now()): number {
  const left = Math.trunc(budgetMs - (now - startedAt));
  return Math.max(200, Math.min(budgetMs, left));
}

function statementTimeoutSql(ms: number): string {
  return `set local statement_timeout = '${clampStatementTimeout(ms)}ms'`;
}

// Which full-text plan to run.
//
// "ORDER BY id LIMIT 51" lets the planner walk prompts_pkey and test the
// tsquery on each row. That is quick when matches sit at the low ids, and
// slow when they are rare or spread out (a zero-match word, or
// a multi-word AND): the walk continues until the statement timeout.
// "prompts for teachers" is already the single word "teachers" here,
// because searchQueryForDb has dropped the filler words.
//
// The fenced plan is a MATERIALIZED CTE of ids, so the GIN lookup cannot
// be flattened into that id walk. It collects every match before sorting,
// which is faster only when the walk would scan until the timeout. For a
// common word or a common multi-word AND ("travel itinerary", "content
// writing") the walk finds 51 rows early and returns first. Starting those
// on the fence made them slower than production (16 Dec, India check).
// Every query therefore walks ids first, for up to 1.6s. The fence is only
// the timeout retry, capped at 1.2s. Later statements in the attempt share
// what is left of that cap. The retry does not turn index scans off.
export function fullTextSearchPlan(attempt: 1 | 2): { ftsFence: boolean; timeoutMs: number } {
  if (attempt === 1) return { ftsFence: false, timeoutMs: FTS_WALK_TIMEOUT_MS };
  return { ftsFence: true, timeoutMs: FTS_RETRY_TIMEOUT_MS };
}

// The passes the public search runs, in order. Both send production's
// prefix. A single word's first pass is production's id walk for 1.6s,
// including the title scan in that same transaction. The other number is
// not part of that pass. A multi-word AND starts on the GIN lookup with
// the 1.6s budget, because the id walk does not warm that index. The
// retry is the same prefix, capped at 1.2s.
export function searchHasSupplements(query: string, trigram: boolean): boolean {
  const dbq = searchQueryForDb(query.trim().slice(0, 80));
  return useTitleBranch(dbq, trigram) || matchingCategorySlugs(dbq, false).length > 0;
}

// Search transactions raise work_mem for themselves only. At the 4MB
// default, the GIN bitmap for a prefix AND goes lossy: "notes app"
// rechecked 76,703 heap pages (5.3s cold) instead of the 25,584 pages
// that hold its matches (23 Dec, production). 32MB keeps it exact; 16MB
// was still lossy. It is a per-query ceiling, not an allocation.
export const SEARCH_WORK_MEM = "32MB";

// The words the planner's statistics list as common (most_common_elems
// of prompts.search_vector, about 1,000 lexemes, each in at least ~0.6%
// of rows). A single word that no common lexeme starts with matches at
// most a few tens of thousands of rows, so the GIN lookup reads a bounded
// set of pages. The id walk for such a word only finishes early when its
// matches happen to sit at low ids. When they sit in a few late
// categories it cannot: "gardeners" removed 883,814 rows and took 38.8s,
// so it always spent the full 1.6s, read and dirtied pages the retry then
// needed, and left the retry cold (23 Dec, production). Common words keep
// the walk, where matches are spread and 51 turn up early.
export function isCommonSearchWord(word: string, commonElems: readonly string[]): boolean {
  const w = word.toLowerCase();
  return commonElems.some((e) => e.startsWith(w));
}

let commonElemsCache: { at: number; value: readonly string[] | null } | null = null;

/** Common lexemes from pg_stats, cached per instance. Null when unreadable. */
export async function commonSearchElems(sql: Sql): Promise<readonly string[] | null> {
  const now = Date.now();
  if (commonElemsCache) {
    const ttl = commonElemsCache.value ? 60 * 60_000 : 10 * 60_000;
    if (now - commonElemsCache.at < ttl) return commonElemsCache.value;
  }
  let value: readonly string[] | null = null;
  try {
    const rows = await sql<{ elems: string[] | null }[]>`
      select most_common_elems::text::text[] as elems from pg_stats
      where schemaname = 'public' and tablename = 'prompts' and attname = 'search_vector'
    `;
    const elems = rows[0]?.elems;
    value = Array.isArray(elems) && elems.length > 0 ? elems : null;
  } catch {
    value = null;
  }
  commonElemsCache = { at: now, value };
  return value;
}

export function searchPasses(query: string, commonElems: readonly string[] | null = null): { attempt: 1 | 2; ftsFence: boolean; timeoutMs: number; tsquery: string }[] {
  const dbq = searchQueryForDb(query.trim().slice(0, 80));
  const tsquery = toPrefixTsquery(dbq);
  if (!tsquery) return [];
  const words = dbq.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  // Unknown statistics keep production's order: walk first.
  const rareWord = words.length === 1 && commonElems != null && !isCommonSearchWord(words[0], commonElems);
  const commonWord = words.length === 1 && commonElems != null && isCommonSearchWord(words[0], commonElems);
  const first = words.length >= 2 || rareWord
    ? { ftsFence: true, timeoutMs: FTS_WALK_TIMEOUT_MS }
    : fullTextSearchPlan(1);
  // A known common word retries its walk; everything else retries the fence.
  const second = commonWord
    ? { ftsFence: false, timeoutMs: FTS_RETRY_TIMEOUT_MS }
    : fullTextSearchPlan(2);
  return [
    { attempt: 1, ftsFence: first.ftsFence, timeoutMs: first.timeoutMs, tsquery },
    { attempt: 2, ftsFence: second.ftsFence, timeoutMs: second.timeoutMs, tsquery },
  ];
}

// The trigram title branch matches the typed phrase as a substring of a
// free prompt's title. For a multi-word query that is near-redundant: the
// full-text branch already ANDs every meaningful word over title + body,
// and an exact typed phrase almost never appears verbatim in a title,
// while the trigram scan over common words still costs a full sequential
// statement inside the search transaction (16 Dec P0). Keep it for
// single-word queries, where substring matching finds partial words the
// prefix tsquery cannot (e.g. a mid-word fragment).
export function useTitleBranch(q: string, trigram: boolean): boolean {
  return trigram && q.length >= 3 && q.trim().split(/\s+/).length < 2;
}

export function likeContains(q: string): string {
  return `%${q.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`;
}

function matchingCategorySlugs(q: string, singular: boolean): string[] {
  const n = q.toLowerCase();
  // The main pass matches the typed text, same as production. The additive
  // pass can also name a category by the other number ("potteries" -> Pottery).
  // Whole words only, so "note" cannot pull in a category named Notebook.
  const extras = singular && /^[a-z0-9]+$/.test(n) ? searchTermForms(n).slice(1) : [];
  return PROMPT_CATEGORIES.filter((c) => {
    const label = c.label.toLowerCase();
    const slug = c.slug;
    const typed = label.includes(n) || slug.includes(n);
    if (!singular) return typed;
    if (typed) return false;
    const tokens = `${label} ${slug.replace(/-/g, " ")}`.split(/[^a-z0-9]+/);
    return extras.some((form) => tokens.includes(form));
  }).map((c) => c.slug);
}

const COLS = "id, public_id, category, title, body, use_case, sort_key";

// Every non-retired prompt in the category, 50 per page. The public site
// no longer hides rows where is_free is false. ORDER BY sort_key matches
// the category index prefix (category, is_free, sort_key, id): one
// category is about 1,025 rows, so LIMIT/OFFSET stays on that index
// range instead of scanning the table. The store turns sequential scans
// off for this read. Page is 1-based; null means page 1.
export async function listCategoryPage(
  sql: Sql,
  category: string,
  page: number | null = 1,
  limit = PROMPT_PAGE_SIZE,
): Promise<PromptPage> {
  const safePage = page != null && Number.isInteger(page) && page > 0 ? page : 1;
  const offset = categoryPageOffset(safePage, limit);
  const rows = await sql<Row[]>`
    select ${sql.unsafe(COLS)} from prompts
    where category = ${category} and not retired
    order by sort_key, id
    limit ${limit + 1}
    offset ${offset}
  `;
  const hasNext = rows.length > limit;
  const slice = hasNext ? rows.slice(0, limit) : rows;
  return {
    prompts: slice.map(toPrompt),
    nextCursor: hasNext ? String(safePage + 1) : null,
    hasPrev: safePage > 1 && slice.length > 0,
    prevCursor: safePage > 2 ? String(safePage - 1) : null,
    page: safePage,
  };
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
  opts: { trigram: boolean; limit: number; afterId?: string; beforeId?: string; ftsFence?: boolean; ftsTimeoutMs?: number; startedAt?: number; scope?: "all" | "fts" | "extra" | "alternate"; steadyTimeout?: boolean },
): Promise<{ rows: Row[]; timing: Omit<SearchTiming, "attempt"> }> {
  // Drop filler words ("chatgpt prompts for ...") so head-term searches match.
  const dbq = searchQueryForDb(q);
  const scope = opts.scope ?? "all";
  // The page-returning passes send production's prefix. "alternate" is a
  // later query and can only add the other number. It is never the query
  // the retry uses instead of the prefix.
  const prefix = toPrefixTsquery(dbq);
  const tsquery = scope === "extra" ? null
    : scope === "alternate" ? exactLexemeTsquery(dbq)
    : prefix;
  const slugs = scope === "fts" ? [] : matchingCategorySlugs(dbq, scope === "alternate");
  const useTitle = scope !== "fts" && scope !== "alternate" && useTitleBranch(dbq, opts.trigram);
  const bound = opts.beforeId
    ? sql`and id < ${opts.beforeId}::bigint`
    : opts.afterId
      ? sql`and id > ${opts.afterId}::bigint`
      : sql``;
  const direction = opts.beforeId ? sql`desc` : sql`asc`;
  const take = opts.limit + 1;
  // Prompt search must not surface an incomplete category either: only
  // prompts from complete categories are searchable on the public site.
  const visible = visibleOnly(sql, "prompt_categories", await hiddenColumnAvailable(sql));
  const complete = sql`category in (select slug from prompt_categories where parent_slug is not null and prompt_count >= ${COMPLETE_PROMPT_COUNT} and free_count >= ${COMPLETE_FREE_COUNT} ${visible})`;
  const batches: Row[][] = [];
  const timing = { plan: opts.ftsFence ? "fence" as const : "walk" as const, ftsMs: 0, titleMs: 0, categoryMs: 0 };
  const budget = async () => {
    if (opts.ftsTimeoutMs == null || opts.startedAt == null) return;
    // The single-word walk gives every statement the full cap. Shrinking
    // to the time left, then flooring at 200ms, cancelled the title scan
    // after a walk of about 1.4s and threw that walk away.
    const ms = opts.steadyTimeout ? opts.ftsTimeoutMs : statementBudgetLeft(opts.ftsTimeoutMs, opts.startedAt);
    await sql.unsafe(statementTimeoutSql(ms));
  };
  const started = Date.now();
  await budget();
  if (tsquery && opts.ftsFence) {
    // GIN lookup first, then id order. The complete-category filter and
    // the cursor bound stay outside the fence so they don't pull the
    // planner back onto prompts_pkey.
    // Keep the CTE to ids. Copying every matching body, then sorting,
    // is what makes a cold rare-word lookup slow. The 51 ids are fetched
    // by primary key afterwards, in the same order as the id walk.
    batches.push(await sql<Row[]>`
      with matches as materialized (
        select id, category from prompts
        where not retired and search_vector @@ to_tsquery('simple', ${tsquery})
      )
      select ${sql.unsafe(COLS)} from prompts
      where id in (
        select id from matches
        where ${complete} ${bound}
        order by id ${direction}
        limit ${take}
      )
      order by id ${direction}
    `);
  } else if (tsquery) {
    // GIN on search_vector covers every row. is_free stays on the trigram
    // branch below, because that index is partial (WHERE is_free).
    batches.push(await sql<Row[]>`
      select ${sql.unsafe(COLS)} from prompts
      where not retired and ${complete} and search_vector @@ to_tsquery('simple', ${tsquery}) ${bound}
      order by id ${direction}
      limit ${take}
    `);
  }
  if (tsquery) timing.ftsMs = Date.now() - started;
  const afterFts = Date.now();
  await budget();
  if (useTitle) {
    // "order by id + 0" keeps the same order but stops the planner from
    // walking prompts_pkey and filtering every row for a common word: on
    // 16 Dec "teacher" removed 480,723 rows that way and took 3.96s, past
    // the search timeout. This way it reads the matches through
    // prompts_title_trgm_idx and sorts them (teacher 84ms, '%ion%' 383ms).
    // One ILIKE of the typed word, same as before the plural change.
    // A shorter pattern such as %note% also matches notebook and footnote,
    // and a second title scan spends the attempt budget twice.
    batches.push(await sql<Row[]>`
      select ${sql.unsafe(COLS)} from prompts
      where is_free and not retired and ${complete} and title ilike ${likeContains(dbq)} escape '\\' ${bound}
      order by id + 0 ${direction}
      limit ${take}
    `);
    timing.titleMs = Date.now() - afterFts;
  }
  const afterTitle = Date.now();
  await budget();
  if (slugs.length) {
    batches.push(await sql<Row[]>`
      select ${sql.unsafe(COLS)} from prompts
      where is_free and not retired and ${complete} and category = any(${slugs}) ${bound}
      order by id ${direction}
      limit ${take}
    `);
    timing.categoryMs = Date.now() - afterTitle;
  }
  const byId = new Map<string, Row>();
  for (const batch of batches) for (const row of batch) byId.set(idOf(row), row);
  const rows = [...byId.values()].sort((a, b) => {
    const c = cmpId(idOf(a), idOf(b));
    return opts.beforeId ? -c : c;
  });
  return { rows, timing };
}

export async function searchPromptPage(
  sql: Sql,
  query: string,
  cursor: string | null,
  opts: { trigram: boolean; limit?: number; ftsFence?: boolean; ftsTimeoutMs?: number; scope?: "all" | "fts" | "extra" | "alternate"; steadyTimeout?: boolean },
): Promise<PromptPage> {
  const limit = opts.limit ?? PROMPT_PAGE_SIZE;
  const q = query.trim().slice(0, 80);
  const afterId = decodeCursor(cursor)?.i;
  if (opts.ftsTimeoutMs != null) clampStatementTimeout(opts.ftsTimeoutMs);
  const ftsFence = opts.ftsFence === true;
  const startedAt = opts.ftsTimeoutMs != null ? Date.now() : undefined;
  const branch = { trigram: opts.trigram, limit, ftsFence, ftsTimeoutMs: opts.ftsTimeoutMs, startedAt, scope: opts.scope, steadyTimeout: opts.steadyTimeout };
  const forward = await searchBranches(sql, q, { ...branch, afterId });
  const searchTiming: SearchTiming = { ...forward.timing, attempt: 1, plan: ftsFence ? "fence" : "walk" };
  const rows = forward.rows;
  const hasNext = rows.length > limit;
  const page = hasNext ? rows.slice(0, limit) : rows;
  const nextCursor = hasNext ? encodeCursor({ i: idOf(page[page.length - 1]) }) : null;
  if (!afterId || page.length === 0) {
    return { prompts: page.map(toPrompt), rank: page.map(idOf), nextCursor, hasPrev: false, prevCursor: null, searchTiming };
  }
  const prev = await searchBranches(sql, q, { ...branch, beforeId: idOf(page[0]) });
  if (prev.rows.length === 0) {
    return { prompts: page.map(toPrompt), rank: page.map(idOf), nextCursor, hasPrev: false, prevCursor: null, searchTiming };
  }
  const prevCursor = prev.rows.length <= limit ? null : encodeCursor({ i: idOf(prev.rows[limit]) });
  return { prompts: page.map(toPrompt), rank: page.map(idOf), nextCursor, hasPrev: true, prevCursor, searchTiming };
}

/** SQLSTATE 57014, the same code a statement_timeout raises. */
export function statementTimeoutError(): Error {
  return Object.assign(new Error("canceling statement due to statement timeout"), { code: "57014" });
}

// The other-number query is only an addition. A timeout on a page that
// already has rows keeps those rows. A timeout on an empty page, or no
// time left to try the addition, must throw so the fence retry runs with
// its own budget. Otherwise "no results" is cached for five minutes.
export async function finishWithAlternate<T extends { prompts: readonly unknown[]; nextCursor: string | null }>(
  page: T,
  opts: {
    altBudget: number;
    hasAlternate: boolean;
    isTimeout: (e: unknown) => boolean;
    runAlternate: () => Promise<T>;
    merge: (page: T, extra: T) => T;
  },
): Promise<T> {
  if (page.nextCursor != null || !opts.hasAlternate) return page;
  if (opts.altBudget < 200) {
    if (page.prompts.length === 0) throw statementTimeoutError();
    return page;
  }
  try {
    return opts.merge(page, await opts.runAlternate());
  } catch (e) {
    if (!opts.isTimeout(e)) throw e;
    if (page.prompts.length === 0) throw e;
    return page;
  }
}

// Combine a prefix page with a later page. Rows already in the prefix stay.
// A full prefix page keeps its next cursor when the addition does not grow it.
export function mergePromptPages(primary: PromptPage, extra: PromptPage, limit = PROMPT_PAGE_SIZE): PromptPage {
  const items = new Map<string, { prompt: Prompt; rank: string }>();
  const push = (page: PromptPage) => {
    page.prompts.forEach((prompt, i) => {
      items.set(prompt.id, { prompt, rank: page.rank?.[i] ?? "" });
    });
  };
  push(primary);
  push(extra);
  const merged = [...items.values()].sort((a, b) => cmpId(a.rank, b.rank));
  const sliced = merged.length > limit ? merged.slice(0, limit) : merged;
  const hadMore = primary.nextCursor != null || extra.nextCursor != null;
  const hasNext = merged.length > limit || (hadMore && sliced.length >= limit && sliced.length > 0);
  const timing = primary.searchTiming
    ? {
        ...primary.searchTiming,
        ftsMs: primary.searchTiming.ftsMs + (extra.searchTiming?.ftsMs ?? 0),
        titleMs: primary.searchTiming.titleMs + (extra.searchTiming?.titleMs ?? 0),
        categoryMs: primary.searchTiming.categoryMs + (extra.searchTiming?.categoryMs ?? 0),
      }
    : extra.searchTiming;
  return {
    prompts: sliced.map((x) => x.prompt),
    rank: sliced.map((x) => x.rank),
    nextCursor: hasNext && sliced.length > 0 ? encodeCursor({ i: sliced[sliced.length - 1].rank }) : null,
    hasPrev: primary.hasPrev,
    prevCursor: primary.prevCursor,
    searchTiming: timing,
    failed: primary.failed,
  };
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
  const visible = visibleOnly(sql, "prompt_categories", await hiddenColumnAvailable(sql));
  const rows = await sql<StoredCategoryPreview[]>`
    select preview_titles as titles, preview_samples as samples
    from prompt_categories
    where slug = ${category} and parent_slug is not null ${visible}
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
    const visible = visibleOnly(sql, "prompt_categories", await hiddenColumnAvailable(sql));
    const rows = await sql.begin(async (tx) => {
      await tx.unsafe("set local statement_timeout = '5s'");
      return await tx<{ n: number }[]>`
        select count(*)::int as n from prompt_categories
        where parent_slug is not null and prompt_count > 0 ${visible}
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
  const visible = visibleOnly(sql, "prompt_categories", await hiddenColumnAvailable(sql));
  const [row] = await sql<{ n: number }[]>`select count(*)::int as n from prompt_categories where parent_slug is not null and prompt_count >= ${COMPLETE_PROMPT_COUNT} and free_count >= ${COMPLETE_FREE_COUNT} ${visible}`;
  return Number(row?.n || 0);
}

export async function listGroups(sql: Sql): Promise<DbGroup[]> {
  const visible = visibleOnly(sql, "c", await hiddenColumnAvailable(sql));
  const rows = await sql<{ slug: string; name: string; emoji: string; blurb: string; categories: number; prompts: string }[]>`
    select g.slug, g.name, g.emoji, g.blurb,
      count(c.slug) filter (where c.prompt_count >= ${COMPLETE_PROMPT_COUNT} and c.free_count >= ${COMPLETE_FREE_COUNT} ${visible})::int as categories,
      coalesce(sum(c.prompt_count) filter (where c.prompt_count >= ${COMPLETE_PROMPT_COUNT} and c.free_count >= ${COMPLETE_FREE_COUNT} ${visible}), 0)::text as prompts
    from prompt_categories g
    left join prompt_categories c on c.parent_slug = g.slug
    where g.parent_slug is null
    group by g.slug, g.name, g.emoji, g.blurb, g.sort_order
    order by g.sort_order, g.name
  `;
  return rows.map((r) => ({ ...r, prompts: Number(r.prompts) }));
}

export async function listChildCategories(sql: Sql, group: string, cursor: string | null, limit = CATEGORY_PAGE): Promise<{ categories: DbCategory[]; nextCursor: string | null }> {
  const visible = visibleOnly(sql, "c", await hiddenColumnAvailable(sql));
  const after = cursor && /^[a-z0-9-]{1,80}$/.test(cursor) ? cursor : null;
  const rows = after
    ? await sql<DbCategory[]>`
        select c.slug, c.name, c.emoji, c.blurb, c.caption,
          c.prompt_count as "promptCount", c.free_count as "freeCount",
          c.parent_slug as "groupSlug", g.name as "groupName"
        from prompt_categories c
        join prompt_categories g on g.slug = c.parent_slug
        where c.parent_slug = ${group} and c.slug > ${after}
          and c.prompt_count >= ${COMPLETE_PROMPT_COUNT} and c.free_count >= ${COMPLETE_FREE_COUNT} ${visible}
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
          and c.prompt_count >= ${COMPLETE_PROMPT_COUNT} and c.free_count >= ${COMPLETE_FREE_COUNT} ${visible}
        order by c.slug
        limit ${limit + 1}
      `;
  const hasNext = rows.length > limit;
  const page = hasNext ? rows.slice(0, limit) : rows;
  return { categories: page, nextCursor: hasNext ? page[page.length - 1].slug : null };
}

export async function searchCategories(sql: Sql, query: string, limit = 12): Promise<DbCategory[]> {
  const visible = visibleOnly(sql, "c", await hiddenColumnAvailable(sql));
  const q = searchQueryForDb(query.trim().slice(0, 80));
  const ts = toPrefixTsquery(q);
  if (!ts) return [];
  return sql<DbCategory[]>`
    select c.slug, c.name, c.emoji, c.blurb, c.caption,
      c.prompt_count as "promptCount", c.free_count as "freeCount",
      c.parent_slug as "groupSlug", coalesce(g.name, '') as "groupName"
    from prompt_categories c
    left join prompt_categories g on g.slug = c.parent_slug
    where c.parent_slug is not null
      and c.prompt_count >= ${COMPLETE_PROMPT_COUNT} and c.free_count >= ${COMPLETE_FREE_COUNT} ${visible}
      and (
        c.search_vector @@ to_tsquery('simple', ${ts})
        or c.name ilike ${likeContains(q)} escape '\\'
      )
    order by c.name
    limit ${limit}
  `;
}

export async function listPublicCategories(sql: Sql, offset: number, limit: number): Promise<DbCategory[]> {
  const visible = visibleOnly(sql, "c", await hiddenColumnAvailable(sql));
  const safeOffset = Number.isInteger(offset) && offset > 0 ? offset : 0;
  const safeLimit = Number.isInteger(limit) && limit > 0 ? Math.min(limit, 100) : 50;
  return sql<DbCategory[]>`
    select c.slug, c.name, c.emoji, c.blurb, c.caption,
      c.prompt_count as "promptCount", c.free_count as "freeCount",
      c.parent_slug as "groupSlug", coalesce(g.name, '') as "groupName"
    from prompt_categories c
    left join prompt_categories g on g.slug = c.parent_slug
    where c.parent_slug is not null
      and c.prompt_count >= ${COMPLETE_PROMPT_COUNT} and c.free_count >= ${COMPLETE_FREE_COUNT} ${visible}
    order by c.slug
    offset ${safeOffset}
    limit ${safeLimit}
  `;
}

export async function readCategory(sql: Sql, slug: string): Promise<DbCategory | null> {
  const visible = visibleOnly(sql, "c", await hiddenColumnAvailable(sql));
  // Incomplete categories read as missing: the single category page
  // 404s for them instead of rendering their partial prompts.
  const rows = await sql<DbCategory[]>`
    select c.slug, c.name, c.emoji, c.blurb, c.caption,
      c.prompt_count as "promptCount", c.free_count as "freeCount",
      c.parent_slug as "groupSlug", coalesce(g.name, '') as "groupName"
    from prompt_categories c
    left join prompt_categories g on g.slug = c.parent_slug
    where c.slug = ${slug} and c.parent_slug is not null
      and c.prompt_count >= ${COMPLETE_PROMPT_COUNT} and c.free_count >= ${COMPLETE_FREE_COUNT} ${visible}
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
  const visible = visibleOnly(sql, "prompt_categories", await hiddenColumnAvailable(sql));
  try {
    return await sql<{ slug: string; lastmod: Date | null }[]>`
      select slug, last_prompt_at as lastmod
      from prompt_categories
      where parent_slug is not null
        and prompt_count >= ${COMPLETE_PROMPT_COUNT} and free_count >= ${COMPLETE_FREE_COUNT} ${visible}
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
        and prompt_count >= ${COMPLETE_PROMPT_COUNT} and free_count >= ${COMPLETE_FREE_COUNT} ${visible}
      order by slug
      offset ${offset}
      limit ${limit}
    `;
  }
}

export function resetHiddenColumnCacheForTests(): void {
  hiddenColumnCache = null;
}
