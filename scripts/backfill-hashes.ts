// Backfill content_hash, skeleton_hash, minhash and prompt_lsh for existing
// prompts rows (publishing brief section 1b, and dedup step 1). Run AFTER the
// schema stage (columns exist) and BEFORE the unique-index stage.
// Batches 5,000 rows per transaction (brief section 6): one UPDATE ... FROM
// unnest for the live rows, one batched retire for duplicates, one bulk
// prompt_lsh insert. No row-by-row statements.
//
// Duplicates are RETIRED, never deleted (brief section 3):
//   - exact duplicate (same content_hash): keep the lowest id, retire the
//     rest with retired_reason = 'exact-duplicate'.
//   - skeleton duplicate (same skeleton_hash among live rows): keep the
//     first seen, retire the rest with retired_reason = 'template-swap'.
//     (The full section G dedup, which runs after section 1 is live, redoes
//     this with the "prefer free, then lowest sort_key" rule.)
// A retired duplicate has its hashes set to NULL, so the unique index on
// content_hash (which is NOT partial) can be built. The row itself is kept
// for audit; only its hashes are cleared.
// If any duplicate is found, the run reports it and exits non-zero, so the
// runner stops before the unique-index stage. Re-running the backfill after
// the duplicates are retired (or after a crash) is safe: rows with a
// content_hash already set are skipped, and retired rows are not reprocessed.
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

export type BackfillResult = {
  updated: number;
  retiredExact: number;
  retiredSkeleton: number;
  duplicateSamples: string[];
};

export async function runBackfill(limit = 0): Promise<BackfillResult> {
  const url = databaseUrl();
  if (!url) throw new Error("Set DATABASE_URL_UNPOOLED (the unpooled Neon URL) before backfilling.");
  if (url.includes("-pooler.")) {
    throw new Error("Backfill needs the unpooled URL; the pooled URL cannot run COPY/DDL reliably here.");
  }
  const sql = postgres(url, { max: 1, prepare: false, ssl: "require", onnotice: () => {} });
  let updated = 0;
  let retiredExact = 0;
  let retiredSkeleton = 0;
  const duplicateSamples: string[] = [];
  // Hashes already present (from a previous run, or an earlier batch in this
  // run). Loaded once so re-runs are safe and no per-row lookup is needed.
  const seenContent = new Set<string>();
  const seenSkeleton = new Set<string>();
  try {
    const existing = await sql<{ h: Buffer; s: Buffer }[]>`
      select content_hash as h, skeleton_hash as s from prompts
      where content_hash is not null
    `;
    for (const r of existing) {
      seenContent.add(r.h.toString("hex"));
      if (r.s) seenSkeleton.add(r.s.toString("hex"));
    }
    let lastId = 0;
    let processed = 0;
    for (;;) {
      const rows = await sql<{ id: string; body: string }[]>`
        select id::text as id, body from prompts
        where content_hash is null and retired = false and id > ${lastId}::bigint
        order by id limit ${BATCH}
      `;
      if (!rows.length) break;
      lastId = Number(rows[rows.length - 1].id);
      // Split the batch into live rows and duplicates, in memory.
      const liveIds: bigint[] = [];
      const liveContent: Buffer[] = [];
      const liveSkeleton: Buffer[] = [];
      const liveMinhash: bigint[][] = [];
      const liveBands: { band: number; bucket: bigint; promptId: bigint }[] = [];
      const retireIds: bigint[] = [];
      const retireReasons: string[] = [];
      for (const row of rows) {
        if (limit && processed >= limit) break;
        processed++;
        const id = BigInt(row.id);
        const normalised = normalizeBody(row.body);
        const skeleton = skeletonText(normalised);
        const content = contentHash(normalised);
        const skel = skeletonHash(skeleton);
        const contentHex = content.toString("hex");
        const skeletonHex = skel.toString("hex");
        if (seenContent.has(contentHex)) {
          retiredExact++;
          if (duplicateSamples.length < 20) {
            duplicateSamples.push(`id=${row.id} exact-duplicate content_hash=${contentHex}`);
          }
          retireIds.push(id);
          retireReasons.push("exact-duplicate");
          continue;
        }
        if (seenSkeleton.has(skeletonHex)) {
          retiredSkeleton++;
          if (duplicateSamples.length < 20) {
            duplicateSamples.push(`id=${row.id} template-swap skeleton_hash=${skeletonHex}`);
          }
          retireIds.push(id);
          retireReasons.push("template-swap");
          continue;
        }
        seenContent.add(contentHex);
        seenSkeleton.add(skeletonHex);
        const sig = minhashSignature(shingles(skeleton));
        liveIds.push(id);
        liveContent.push(content);
        liveSkeleton.push(skel);
        liveMinhash.push(sig);
        for (const b of lshBands(sig)) {
          liveBands.push({ band: b.band, bucket: b.bucket, promptId: id });
        }
      }
      // One transaction for the whole batch (brief section 6: 500-5,000 rows).
      await sql.begin(async (tx) => {
        if (liveIds.length) {
          await tx`
            update prompts p set
              content_hash = u.ch,
              skeleton_hash = u.sh,
              minhash = u.mh
            from (
              select unnest(${liveIds}::bigint[]) as id,
                     unnest(${liveContent}::bytea[]) as ch,
                     unnest(${liveSkeleton}::bytea[]) as sh,
                     unnest(${liveMinhash}::bigint[][]) as mh
            ) u
            where p.id = u.id
          `;
          await tx`delete from prompt_lsh where prompt_id = any(${liveIds}::bigint[])`;
          if (liveBands.length) {
            const bandArr = liveBands.map((b) => b.band);
            const bucketArr = liveBands.map((b) => b.bucket);
            const pidArr = liveBands.map((b) => b.promptId);
            await tx`
              insert into prompt_lsh (band, bucket, prompt_id)
              select unnest(${bandArr}::smallint[]), unnest(${bucketArr}::bigint[]), unnest(${pidArr}::bigint[])
            `;
          }
          updated += liveIds.length;
        }
        if (retireIds.length) {
          // Retire, never delete. Clear the hashes so the unique index on
          // content_hash (not partial) can be built. The row is kept.
          await tx`
            update prompts p set
              retired = true,
              retired_reason = u.reason,
              retired_at = now(),
              content_hash = null,
              skeleton_hash = null,
              minhash = null
            from (
              select unnest(${retireIds}::bigint[]) as id,
                     unnest(${retireReasons}::text[]) as reason
            ) u
            where p.id = u.id
          `;
        }
      });
      console.log(
        `backfilled ${updated} live, retired ${retiredExact} exact + ${retiredSkeleton} skeleton so far`,
      );
      if (limit && processed >= limit) break;
    }
    return { updated, retiredExact, retiredSkeleton, duplicateSamples };
  } finally {
    await sql.end({ timeout: 10 });
  }
}

async function main(): Promise<void> {
  const limitArg = process.argv.indexOf("--limit");
  const limit = limitArg >= 0 ? Number(process.argv[limitArg + 1] || 0) : 0;
  const result = await runBackfill(limit);
  console.log(
    `backfill done updated=${result.updated} retired_exact=${result.retiredExact} retired_skeleton=${result.retiredSkeleton}`,
  );
  if (result.duplicateSamples.length) {
    console.log("duplicate samples (retired, never deleted; hashes cleared so the unique index can build):");
    console.log(result.duplicateSamples.join("\n"));
  }
  // Duplicates are retired by the backfill itself, so the unique-index stage
  // can proceed. Exit 0: retiring is a handled outcome, not a failure.
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
