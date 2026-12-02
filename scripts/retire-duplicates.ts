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
//   DATABASE_URL_UNPOOLED=... npx tsx scripts/retire-duplicates.ts --confirm yes

import postgres from "postgres";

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

type DupGroup = {
  hash: Buffer;
  ids: string[];
  public_ids: string[];
  is_free: boolean[];
  sort_keys: number[];
};

async function retireGroups(
  sql: ReturnType<typeof postgres>,
  groups: DupGroup[],
  kind: "exact-duplicate" | "template-swap",
): Promise<number> {
  let retired = 0;
  for (const g of groups) {
    // Keeper: prefer free, then lowest sort_key, then lowest id.
    // Order the group's rows by that rule and keep the first.
    const order = g.ids
      .map((id, i) => ({ id, publicId: g.public_ids[i], isFree: g.is_free[i], sortKey: g.sort_keys[i] }))
      .sort((a, b) => {
        if (a.isFree !== b.isFree) return a.isFree ? -1 : 1;
        if (a.sortKey !== b.sortKey) return a.sortKey - b.sortKey;
        return BigInt(a.id) < BigInt(b.id) ? -1 : 1;
      });
    const keeper = order[0];
    const retireIds = order.slice(1).map((r) => BigInt(r.id));
    if (!retireIds.length) continue;
    const reason = `${kind} of ${keeper.publicId}`;
    await sql`
      update prompts set
        retired = true,
        retired_reason = ${reason},
        retired_at = now(),
        content_hash = null,
        skeleton_hash = null,
        minhash = null
      where id = any(${retireIds}::bigint[])
    `;
    await sql`delete from prompt_lsh where prompt_id = any(${retireIds}::bigint[])`;
    retired += retireIds.length;
  }
  return retired;
}

export async function runRetire(): Promise<{ retiredExact: number; retiredSkeleton: number }> {
  const url = databaseUrl();
  if (!url) throw new Error("Set DATABASE_URL_UNPOOLED (the unpooled Neon URL) before retiring.");
  if (url.includes("-pooler.")) {
    throw new Error("Retiring needs the unpooled URL.");
  }
  const sql = postgres(url, { max: 1, prepare: false, ssl: "require", onnotice: () => {} });
  try {
    // Exact duplicates: same content_hash, more than one row.
    const exactGroups = await sql<DupGroup[]>`
      select content_hash as hash,
             array_agg(id::text order by is_free desc, sort_key, id) as ids,
             array_agg(public_id order by is_free desc, sort_key, id) as public_ids,
             array_agg(is_free order by is_free desc, sort_key, id) as is_free,
             array_agg(sort_key order by is_free desc, sort_key, id) as sort_keys
      from prompts
      where content_hash is not null
      group by content_hash
      having count(*) > 1
    `;
    console.log(`exact duplicate groups: ${exactGroups.length}`);
    const retiredExact = await retireGroups(sql, exactGroups, "exact-duplicate");
    console.log(`retired ${retiredExact} exact duplicates`);
    // Skeleton duplicates among the rows still live (after exact retire).
    const skeletonGroups = await sql<DupGroup[]>`
      select skeleton_hash as hash,
             array_agg(id::text order by is_free desc, sort_key, id) as ids,
             array_agg(public_id order by is_free desc, sort_key, id) as public_ids,
             array_agg(is_free order by is_free desc, sort_key, id) as is_free,
             array_agg(sort_key order by is_free desc, sort_key, id) as sort_keys
      from prompts
      where not retired and skeleton_hash is not null
      group by skeleton_hash
      having count(*) > 1
    `;
    console.log(`skeleton duplicate groups: ${skeletonGroups.length}`);
    const retiredSkeleton = await retireGroups(sql, skeletonGroups, "template-swap");
    console.log(`retired ${retiredSkeleton} skeleton duplicates`);
    return { retiredExact, retiredSkeleton };
  } finally {
    await sql.end({ timeout: 10 });
  }
}

async function main(): Promise<void> {
  const confirm = arg("--confirm") || "";
  if (confirm !== "yes") {
    console.error(
      'Refusing to retire: pass --confirm yes. This changes live rows; run it only after Shenick has OK\'d the duplicate counts from the backfill report.',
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
