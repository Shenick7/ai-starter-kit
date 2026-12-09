// Re-pick which 25 live prompts occupy the free slots (sort keys 1–25).
// One transaction, and only rows that trade places are updated. Cached
// prompt_count / free_count are not written. A dry run returns the plan
// and does not open a writing transaction.

import "server-only";

import {
  REPLACE_FREE,
  REPLACE_TARGET,
  chooseFreeSet,
  distinctStems,
  maxSharedSubject,
  subjectWords,
  twoWordStem,
} from "./replace-quality";
import type { Sql } from "./ingest-core";

export type RepickPick = {
  id: string;
  public_id: string;
  title: string;
  sort_key: number;
  stem: string;
  subjects: string[];
};

export type RepickResult = {
  category: string;
  dry_run: boolean;
  written: boolean;
  cap_relaxed: boolean;
  before: RepickPick[];
  after: RepickPick[];
  distinct_stems_before: number;
  distinct_stems_after: number;
  max_shared_subject_before: number;
  max_shared_subject_after: number;
};

type LiveRow = {
  id: string;
  public_id: string;
  title: string;
  sort_key: number;
  is_free: boolean;
};

function fail(code: string, message: string): Error {
  return Object.assign(new Error(message), { code });
}

function toPick(row: LiveRow, sortKey = row.sort_key): RepickPick {
  return {
    id: row.id,
    public_id: row.public_id,
    title: row.title,
    sort_key: sortKey,
    stem: twoWordStem(row.title),
    subjects: subjectWords(row.title),
  };
}

export async function repickFree(sql: Sql, category: string, dryRun: boolean): Promise<RepickResult> {
  const slug = category.trim().toLowerCase();
  if (!slug) throw fail("bad-category", "category is required");
  const [cat] = await sql<{ prompt_count: number; free_count: number }[]>`
    select prompt_count, free_count from prompt_categories
    where slug = ${slug} and parent_slug is not null
  `;
  if (!cat) throw fail("unknown-category", `unknown-category: ${slug}`);
  if (cat.prompt_count < REPLACE_TARGET || cat.free_count < REPLACE_FREE) {
    throw fail("category-not-public", `category-not-public: ${slug} is not a complete public category`);
  }
  const live = await sql<LiveRow[]>`
    select id::text as id, public_id, title, sort_key, is_free
    from prompts
    where category = ${slug} and not retired
    order by sort_key asc, id asc
  `;
  const slots = live.filter((row) => row.sort_key >= 1 && row.sort_key <= REPLACE_FREE);
  const freeRows = live.filter((row) => row.is_free);
  if (slots.length !== REPLACE_FREE || freeRows.length !== REPLACE_FREE || freeRows.some((row) => row.sort_key < 1 || row.sort_key > REPLACE_FREE)) {
    throw fail("free-slots-mismatch", "free slots are not exactly sort keys 1-25");
  }
  if (live.length < REPLACE_TARGET) {
    throw fail("live-count", `category has ${live.length} live prompts`);
  }
  const choice = chooseFreeSet(live.map((row) => ({ id: row.id, title: row.title, sortKey: row.sort_key })));
  if (choice.ids.length !== REPLACE_FREE) {
    throw fail("repick-short", `could only choose ${choice.ids.length} free prompts`);
  }
  const byId = new Map(live.map((row) => [row.id, row]));
  const chosen = new Set(choice.ids);
  const outgoing = slots.filter((row) => !chosen.has(row.id));
  const incoming = choice.ids.map((id) => byId.get(id)).filter((row): row is LiveRow => !!row && (row.sort_key < 1 || row.sort_key > REPLACE_FREE));
  if (incoming.length !== outgoing.length) {
    throw fail("repick-mismatch", "free slot swap is unbalanced");
  }
  const nextKey = new Map<string, number>();
  for (let i = 0; i < incoming.length; i++) {
    nextKey.set(incoming[i].id, outgoing[i].sort_key);
    nextKey.set(outgoing[i].id, incoming[i].sort_key);
  }
  const afterRows = choice.ids.map((id) => {
    const row = byId.get(id);
    if (!row) throw fail("repick-mismatch", "chosen prompt is missing");
    return toPick(row, nextKey.get(id) ?? row.sort_key);
  });
  const before = slots.map((row) => toPick(row));
  const result: RepickResult = {
    category: slug,
    dry_run: dryRun,
    written: false,
    cap_relaxed: choice.capRelaxed,
    before,
    after: afterRows.sort((a, b) => a.sort_key - b.sort_key),
    distinct_stems_before: distinctStems(before.map((row) => row.title)),
    distinct_stems_after: distinctStems(afterRows.map((row) => row.title)),
    max_shared_subject_before: maxSharedSubject(before.map((row) => row.title)),
    max_shared_subject_after: maxSharedSubject(afterRows.map((row) => row.title)),
  };
  if (dryRun || nextKey.size === 0) return result;

  const ids = [...nextKey.keys()];
  const keys = ids.map((id) => nextKey.get(id) as number);
  await sql.begin(async (tx) => {
    await tx`set local statement_timeout = '20s'`;
    await tx`select pg_advisory_xact_lock(hashtext(${slug}))`;
    const [cache] = await tx<{ prompt_count: number; free_count: number }[]>`
      select prompt_count, free_count from prompt_categories where slug = ${slug} for update
    `;
    const beforeCount = cache?.prompt_count ?? 0;
    const beforeFree = cache?.free_count ?? 0;
    await tx`
      update prompts p set
        sort_key = v.sort_key,
        is_free = (v.sort_key <= 25)
      from (select unnest(${ids}::bigint[]) as id, unnest(${keys}::int[]) as sort_key) v
      where p.id = v.id and p.category = ${slug} and not p.retired
    `;
    const [after] = await tx<{ n: number; f: number; slots: number }[]>`
      select count(*)::int as n,
             count(*) filter (where is_free)::int as f,
             count(*) filter (where sort_key between 1 and 25)::int as slots
      from prompts where category = ${slug} and not retired
    `;
    if (!after || after.n !== live.length || after.f !== REPLACE_FREE || after.slots !== REPLACE_FREE) {
      throw fail("repick-count-changed", "re-pick would change live counts");
    }
    const [cacheAfter] = await tx<{ prompt_count: number; free_count: number }[]>`
      select prompt_count, free_count from prompt_categories where slug = ${slug}
    `;
    if (!cacheAfter || cacheAfter.prompt_count !== beforeCount || cacheAfter.free_count !== beforeFree) {
      throw fail("repick-count-changed", "re-pick would change cached counts");
    }
  });
  result.written = true;
  return result;
}
