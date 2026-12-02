// Backfill content_hash, skeleton_hash, minhash and prompt_lsh for existing
// prompts rows (publishing brief section 1b, and dedup step 1). Run AFTER the
// schema stage (columns exist) and BEFORE the unique-index stage.
// 5,000 rows at a time, one worker, unpooled connection. Idempotent: only
// rows with content_hash IS NULL are processed, and LSH bands are replaced
// per row. Reports exact duplicates (same content_hash) instead of failing —
// retire those (brief section G) before creating the unique index.
//
//   DATABASE_URL_UNPOOLED=... npx tsx scripts/backfill-hashes.ts [--limit N]

import postgres from "postgres";
import {
  contentHash,
  lshBands,
  minhashSignature,
  normalizeBody,
  shingles,
  skeletonHash,
  skeletonText,
} from "../lib/ingest";

const BATCH = 5_000;

function databaseUrl(): string {
  return (
    process.env.DATABASE_URL_UNPOOLED ||
    process.env.DATABASE_URL_NON_POOLING ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    ""
  );
}

export async function runBackfill(limit = 0): Promise<{ updated: number; duplicates: number; duplicateSamples: string[] }> {
  const url = databaseUrl();
  if (!url) throw new Error("Set DATABASE_URL_UNPOOLED (the unpooled Neon URL) before backfilling.");
  if (url.includes("-pooler.")) {
    throw new Error("Backfill needs the unpooled URL; the pooled URL cannot run COPY/DDL reliably here.");
  }
  const sql = postgres(url, { max: 1, prepare: false, ssl: "require", onnotice: () => {} });
  let updated = 0;
  let duplicates = 0;
  const duplicateSamples: string[] = [];
  const seenHashes = new Set<string>();
  try {
    // Load the content hashes already present, so duplicates across batches
    // are counted (not just within one batch).
    const existing = await sql<{ h: Buffer }[]>`select content_hash as h from prompts where content_hash is not null`;
    for (const r of existing) seenHashes.add(r.h.toString("hex"));
    let lastId = 0;
    for (;;) {
      const rows = await sql<{ id: string; body: string }[]>`
        select id::text as id, body from prompts
        where content_hash is null and id > ${lastId}::bigint
        order by id limit ${BATCH}
      `;
      if (!rows.length) break;
      lastId = Number(rows[rows.length - 1].id);
      for (const row of rows) {
        if (limit && updated >= limit) break;
        const normalised = normalizeBody(row.body);
        const skeleton = skeletonText(normalised);
        const content = contentHash(normalised);
        const skel = skeletonHash(skeleton);
        const sig = minhashSignature(shingles(skeleton));
        const hex = content.toString("hex");
        if (seenHashes.has(hex)) {
          duplicates++;
          if (duplicateSamples.length < 20) duplicateSamples.push(`id=${row.id} content_hash=${hex}`);
        }
        seenHashes.add(hex);
        await sql`
          update prompts set
            content_hash = ${content},
            skeleton_hash = ${skel},
            minhash = ${sig}
          where id = ${row.id}::bigint
        `;
        await sql`delete from prompt_lsh where prompt_id = ${row.id}::bigint`;
        const bands = lshBands(sig);
        if (bands.length) {
          const bandArr = bands.map((b) => b.band);
          const bucketArr = bands.map((b) => b.bucket);
          await sql`
            insert into prompt_lsh (band, bucket, prompt_id)
            select unnest(${bandArr}::smallint[]), unnest(${bucketArr}::bigint[]), ${row.id}::bigint
          `;
        }
        updated++;
      }
      console.log(`backfilled ${updated} (duplicates so far: ${duplicates})`);
      if (limit && updated >= limit) break;
    }
    return { updated, duplicates, duplicateSamples };
  } finally {
    await sql.end({ timeout: 10 });
  }
}

async function main(): Promise<void> {
  const limitArg = process.argv.indexOf("--limit");
  const limit = limitArg >= 0 ? Number(process.argv[limitArg + 1] || 0) : 0;
  const result = await runBackfill(limit);
  console.log(`backfill done updated=${result.updated} duplicates=${result.duplicates}`);
  if (result.duplicateSamples.length) {
    console.log("duplicate samples (retire these in section G before the unique index):");
    console.log(result.duplicateSamples.join("\n"));
  }
  if (result.duplicates > 0) process.exitCode = 2;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
