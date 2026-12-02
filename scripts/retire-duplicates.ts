// Retire duplicate prompts (publishing brief section 3). Run AFTER the
// backfill has reported duplicate counts and Shenick has OK'd the numbers,
// and BEFORE the unique-index stage. This is a SEPARATE, explicitly
// confirmed stage: it changes live rows, so it needs --confirm yes and
// Shenick's OK on the duplicate counts from the backfill report.
//
// Keeper rule (brief section 3): prefer free, then lowest sort_key, then
// lowest id. The rest are RETIRED, never deleted:
//   - exact duplicate: retired_reason = 'exact-duplicate of <keeper public_id>'
//   - skeleton duplicate: retired_reason = 'template-swap of <keeper public_id>'
// A retired row has its hashes set to NULL, so the unique index on
// content_hash (which is NOT partial) can be built, and its prompt_lsh rows
// are deleted. The row itself is kept for audit; the reason names the keeper
// public_id so the audit trail survives clearing the hash.
// Idempotent: re-running it finds no duplicate groups (retired rows are
// excluded) and retires nothing.
//
// Set-based, batched (brief section 6: 500-5,000 rows per transaction):
// keeper/retire pairs are computed with a window function
// (row_number() over (partition by content_hash/skeleton_hash order by
// is_free desc, sort_key, id)), then the retire UPDATE + the prompt_lsh
// DELETE run in batches of up to 5,000 ids, one transaction per batch.
// No per-group statements, so a crash cannot leave a group half-done.
//
// --dry-run prints the exact report the retire would act on (rows it would
// mark exact-duplicate / template-swap, and how many of those are free,
// by category) with NO writes. Use it to get Shenick's OK on the numbers.
// The backfill calls the same report (computeDuplicateReport) at the end
// and gates the index stage on it, so the counts are always computed from
// the stored hashes (SQL), never from a single run's in-memory counters.
//
//   DATABASE_URL_UNPOOLED=... npx tsx scripts/retire-duplicates.ts --confirm yes
//   DATABASE_URL_UNPOOLED=... npx tsx scripts/retire-duplicates.ts --dry-run

import postgres from "postgres";
import { dbSslFor } from "../lib/ingest";

const RETIRE_BATCH = 5_000;

function databaseUrl(): string {
  return (
    process.env.DATABASE_URL_UNPOOLED ||
    process.env.DATABASE_URL_NON_POOLING ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    ""
  );
}

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

export type DuplicateReport = {
  exactToRetire: number;
  exactFreeToRetire: number;
  exactByCategory: { category: string; n: number; free_n: number }[];
  skeletonToRetire: number;
  skeletonFreeToRetire: number;
  skeletonByCategory: { category: string; n: number; free_n: number }[];
};

// Compute, from the STORED hashes (SQL), the rows the retire would act on.
// Exact duplicates first; skeleton duplicates are counted only among the
// rows that survive the exact retire (so an exact duplicate is never also
// counted as a skeleton duplicate). Free = sort_key <= 25.
export async function computeDuplicateReport(
  sql: ReturnType<typeof postgres>,
): Promise<DuplicateReport> {
  const exactRows = await sql<{ category: string; n: string; free_n: string }[]>`
    with ranked as (
      select category, sort_key,
             row_number() over (partition by content_hash order by is_free desc, sort_key, id) as rn
      from prompts where content_hash is not null
    )
    select category, count(*)::text as n, count(*) filter (where sort_key <= 25)::text as free_n
    from ranked where rn > 1 group by category order by category
  `;
  const skeletonRows = await sql<{ category: string; n: string; free_n: string }[]>`
    with exact_retire as (
      select id from (
        select id, row_number() over (partition by content_hash order by is_free desc, sort_key, id) as rn
        from prompts where content_hash is not null
      ) t where rn > 1
    ),
    ranked as (
      select category, sort_key,
             row_number() over (partition by skeleton_hash order by is_free desc, sort_key, id) as rn
      from prompts
      where not retired and skeleton_hash is not null
        and id not in (select id from exact_retire)
    )
    select category, count(*)::text as n, count(*) filter (where sort_key <= 25)::text as free_n
    from ranked where rn > 1 group by category order by category
  `;
  const sum = (rows: { n: string; free_n: string }[]) => ({
    n: rows.reduce((a, r) => a + Number(r.n), 0),
    free: rows.reduce((a, r) => a + Number(r.free_n), 0),
  });
  const exact = sum(exactRows);
  const skeleton = sum(skeletonRows);
  return {
    exactToRetire: exact.n,
    exactFreeToRetire: exact.free,
    exactByCategory: exactRows.map((r) => ({ category: r.category, n: Number(r.n), free_n: Number(r.free_n) })),
    skeletonToRetire: skeleton.n,
    skeletonFreeToRetire: skeleton.free,
    skeletonByCategory: skeletonRows.map((r) => ({ category: r.category, n: Number(r.n), free_n: Number(r.free_n) })),
  };
}

export function formatDuplicateReport(r: DuplicateReport): string {
  const lines: string[] = [];
  lines.push(`exact-duplicate rows to retire: ${r.exactToRetire} (free: ${r.exactFreeToRetire})`);
  for (const c of r.exactByCategory) lines.push(`  ${c.category}: ${c.n} (free: ${c.free_n})`);
  lines.push(`template-swap rows to retire: ${r.skeletonToRetire} (free: ${r.skeletonFreeToRetire})`);
  for (const c of r.skeletonByCategory) lines.push(`  ${c.category}: ${c.n} (free: ${c.free_n})`);
  lines.push(`total rows to retire: ${r.exactToRetire + r.skeletonToRetire}`);
  return lines.join("\n");
}

// Set-based retire for one kind. Returns the ids to retire + each row's
// keeper public_id (for the reason). Computed with a window function.
async function retireRowsFor(
  sql: ReturnType<typeof postgres>,
  kind: "exact-duplicate" | "template-swap",
): Promise<{ id: bigint; reason: string }[]> {
  const rows =
    kind === "exact-duplicate"
      ? await sql<{ id: string; keeper_public_id: string }[]>`
          with ranked as (
            select id::text as id, public_id,
                   row_number() over (partition by content_hash order by is_free desc, sort_key, id) as rn,
                   first_value(public_id) over (partition by content_hash order by is_free desc, sort_key, id) as keeper_public_id
            from prompts where content_hash is not null
          )
          select id, keeper_public_id from ranked where rn > 1 order by id
        `
      : await sql<{ id: string; keeper_public_id: string }[]>`
          with ranked as (
            select id::text as id, public_id,
                   row_number() over (partition by skeleton_hash order by is_free desc, sort_key, id) as rn,
                   first_value(public_id) over (partition by skeleton_hash order by is_free desc, sort_key, id) as keeper_public_id
            from prompts where not retired and skeleton_hash is not null
          )
          select id, keeper_public_id from ranked where rn > 1 order by id
        `;
  return rows.map((r) => ({ id: BigInt(r.id), reason: `${kind} of ${r.keeper_public_id}` }));
}

async function retireBatch(
  sql: ReturnType<typeof postgres>,
  batch: { id: bigint; reason: string }[],
): Promise<void> {
  // postgres.js types do not accept bigint[] as a template parameter,
  // so pass ids as text and cast to bigint[] in SQL.
  const ids = batch.map((b) => b.id.toString());
  const reasons = batch.map((b) => b.reason);
  await sql.begin(async (tx) => {
    await tx`
      update prompts p set
        retired = true,
        retired_reason = u.reason,
        retired_at = now(),
        content_hash = null,
        skeleton_hash = null,
        minhash = null
      from (
        select unnest(${ids}::bigint[]) as id,
               unnest(${reasons}::text[]) as reason
      ) u
      where p.id = u.id
    `;
    await tx`delete from prompt_lsh where prompt_id = any(${ids}::bigint[])`;
  });
}

export async function runRetire(): Promise<{ retiredExact: number; retiredSkeleton: number }> {
  const url = databaseUrl();
  if (!url) throw new Error("Set DATABASE_URL_UNPOOLED (the unpooled Neon URL) before retiring.");
  if (url.includes("-pooler.")) {
    throw new Error("Retiring needs the unpooled URL.");
  }
  const sql = postgres(url, { max: 1, prepare: false, ssl: dbSslFor(url), onnotice: () => {} });
  try {
    let retiredExact = 0;
    let retiredSkeleton = 0;
    const exactRows = await retireRowsFor(sql, "exact-duplicate");
    console.log(`exact-duplicate rows to retire: ${exactRows.length}`);
    for (let i = 0; i < exactRows.length; i += RETIRE_BATCH) {
      await retireBatch(sql, exactRows.slice(i, i + RETIRE_BATCH));
      retiredExact += Math.min(RETIRE_BATCH, exactRows.length - i);
      console.log(`retired ${retiredExact} exact duplicates so far`);
    }
    const skeletonRows = await retireRowsFor(sql, "template-swap");
    console.log(`template-swap rows to retire: ${skeletonRows.length}`);
    for (let i = 0; i < skeletonRows.length; i += RETIRE_BATCH) {
      await retireBatch(sql, skeletonRows.slice(i, i + RETIRE_BATCH));
      retiredSkeleton += Math.min(RETIRE_BATCH, skeletonRows.length - i);
      console.log(`retired ${retiredSkeleton} skeleton duplicates so far`);
    }
    return { retiredExact, retiredSkeleton };
  } finally {
    await sql.end({ timeout: 10 });
  }
}

export async function runDryRun(): Promise<DuplicateReport> {
  const url = databaseUrl();
  if (!url) throw new Error("Set DATABASE_URL_UNPOOLED (the unpooled Neon URL) before the dry run.");
  if (url.includes("-pooler.")) {
    throw new Error("The dry run needs the unpooled URL.");
  }
  const sql = postgres(url, { max: 1, prepare: false, ssl: dbSslFor(url), onnotice: () => {} });
  try {
    return await computeDuplicateReport(sql);
  } finally {
    await sql.end({ timeout: 10 });
  }
}

async function main(): Promise<void> {
  if (arg("--dry-run") !== undefined || process.argv.includes("--dry-run")) {
    const report = await runDryRun();
    console.log(formatDuplicateReport(report));
    console.log("dry run only — nothing was written.");
    return;
  }
  const confirm = arg("--confirm") || "";
  if (confirm !== "yes") {
    console.error(
      'Refusing to retire: pass --confirm yes. This changes live rows; run it only after Shenick has OK\'d the duplicate counts from the backfill report. Use --dry-run to see the counts first.',
    );
    process.exit(1);
  }
  const result = await runRetire();
  console.log(
    `retire done retired_exact=${result.retiredExact} retired_skeleton=${result.retiredSkeleton}`,
  );
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
