// Backfill content_hash, skeleton_hash, minhash and prompt_lsh for existing
// prompts rows (publishing brief section 1b). Run AFTER the schema stage
// (columns exist) and BEFORE the retire + unique-index stages.
// Batches 5,000 rows per transaction (brief section 6): one UPDATE ... FROM
// unnest for the hashes, one bulk prompt_lsh insert. No row-by-row
// statements.
//
// This step POPULATES hashes and REPORTS duplicates. It does NOT retire
// anything. If any exact or skeleton duplicate is found, it reports the
// counts and exits non-zero, so the runner stops before the unique-index
// stage. Retiring is a separate, explicitly confirmed stage
// (scripts/retire-duplicates.ts), run only after Shenick has OK'd the
// duplicate counts. That stage prefers free, then lowest sort_key, as the
// keeper, and sets retired_reason to 'exact-duplicate of <public_id>' /
// 'template-swap of <public_id>' (brief section 3 style), so the audit
// trail survives clearing the hash. Never delete.
//
// MinHash note: Postgres unnest() on a 2-D array returns every scalar, not
// one row per inner array, so a bigint[][] parameter cannot be unnested
// into one bigint[] per row. Each signature is passed as a text array
// literal (e.g. "{1,2,3,...}") in a text[] and cast to bigint[] per row.
//
//   DATABASE_URL_UNPOOLED=... npx tsx scripts/backfill-hashes.ts [--limit N]

import postgres from "postgres";
import {
  contentHash,
  dbSslFor,
  lshBands,
  minhashSignature,
  normalizeBody,
  shingles,
  skeletonHash,
  skeletonText,
} from "../lib/ingest";
import {
  computeDuplicateReport,
  formatDuplicateReport,
  type DuplicateReport,
} from "./retire-duplicates";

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
  exactDuplicates: number;
  skeletonDuplicates: number;
  duplicateSamples: string[];
  report: DuplicateReport;
};

export async function runBackfill(limit = 0): Promise<BackfillResult> {
  const url = databaseUrl();
  if (!url) throw new Error("Set DATABASE_URL_UNPOOLED (the unpooled Neon URL) before backfilling.");
  if (url.includes("-pooler.")) {
    throw new Error("Backfill needs the unpooled URL; the pooled URL cannot run COPY/DDL reliably here.");
  }
  const sql = postgres(url, { max: 1, prepare: false, ssl: dbSslFor(url), onnotice: () => {} });
  let updated = 0;
  let exactDuplicates = 0;
  let skeletonDuplicates = 0;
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
        order by prompts.id limit ${BATCH}
      `;
      if (!rows.length) break;
      lastId = Number(rows[rows.length - 1].id);
      const ids: bigint[] = [];
      const contents: string[] = [];
      const skeletons: string[] = [];
      const minhashLiterals: string[] = [];
      const bands: { band: number; bucket: bigint; promptId: bigint }[] = [];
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
        // Count duplicates, but store the hash anyway: the retire stage
        // finds them by querying the stored hashes. Nothing is retired here.
        if (seenContent.has(contentHex)) {
          exactDuplicates++;
          if (duplicateSamples.length < 20) {
            duplicateSamples.push(`id=${row.id} exact-duplicate content_hash=${contentHex}`);
          }
        } else {
          seenContent.add(contentHex);
        }
        if (seenSkeleton.has(skeletonHex)) {
          skeletonDuplicates++;
          if (duplicateSamples.length < 20) {
            duplicateSamples.push(`id=${row.id} skeleton-duplicate skeleton_hash=${skeletonHex}`);
          }
        } else {
          seenSkeleton.add(skeletonHex);
        }
        const sig = minhashSignature(shingles(skeleton));
        ids.push(id);
        contents.push(content.toString("hex"));
        skeletons.push(skel.toString("hex"));
        // One array literal per signature; cast to bigint[] per row in SQL.
        minhashLiterals.push(`{${sig.map((v) => v.toString()).join(",")}}`);
        for (const b of lshBands(sig)) {
          bands.push({ band: b.band, bucket: b.bucket, promptId: id });
        }
      }
      if (!ids.length) break;
      // postgres.js types do not accept bigint[] as a template parameter,
      // so pass ids/buckets as text and cast to bigint[] in SQL.
      const idsText = ids.map((v) => v.toString());
      // One transaction for the whole batch (brief section 6: 500-5,000 rows).
      await sql.begin(async (tx) => {
        await tx`
          update prompts p set
            content_hash = u.ch,
            skeleton_hash = u.sh,
            minhash = u.mh
          from (
            select unnest(${idsText}::bigint[]) as id,
                   decode(unnest(${contents}::text[]), 'hex') as ch,
                   decode(unnest(${skeletons}::text[]), 'hex') as sh,
                   (unnest(${minhashLiterals}::text[]))::bigint[] as mh
          ) u
          where p.id = u.id
        `;
        await tx`delete from prompt_lsh where prompt_id = any(${idsText}::bigint[])`;
        if (bands.length) {
          const bandArr = bands.map((b) => b.band);
          const bucketArr = bands.map((b) => b.bucket.toString());
          const pidArr = bands.map((b) => b.promptId.toString());
          await tx`
            insert into prompt_lsh (band, bucket, prompt_id)
            select unnest(${bandArr}::smallint[]), unnest(${bucketArr}::bigint[]), unnest(${pidArr}::bigint[])
          `;
        }
        updated += ids.length;
      });
      console.log(
        `backfilled ${updated} rows, exact duplicates ${exactDuplicates}, skeleton duplicates ${skeletonDuplicates} so far`,
      );
      if (limit && processed >= limit) break;
    }
    // The in-memory counters above only cover rows hashed in THIS run, and
    // an exact duplicate is also counted as a skeleton duplicate. The gate
    // uses the SQL report over the STORED hashes instead, so a re-run after
    // a STOP still sees the real numbers (the rows are already hashed, so
    // the run counters would report 0 and wrongly proceed to indexes).
    const report = await computeDuplicateReport(sql);
    console.log(formatDuplicateReport(report));
    return {
      updated,
      exactDuplicates: report.exactToRetire,
      skeletonDuplicates: report.skeletonToRetire,
      duplicateSamples,
      report,
    };
  } finally {
    await sql.end({ timeout: 10 });
  }
}

async function main(): Promise<void> {
  const limitArg = process.argv.indexOf("--limit");
  const limit = limitArg >= 0 ? Number(process.argv[limitArg + 1] || 0) : 0;
  const result = await runBackfill(limit);
  console.log(
    `backfill done updated=${result.updated} exact_duplicates=${result.exactDuplicates} skeleton_duplicates=${result.skeletonDuplicates}`,
  );
  if (result.duplicateSamples.length) {
    console.log("duplicate samples (reported only — nothing retired here):");
    console.log(result.duplicateSamples.join("\n"));
  }
  if (result.exactDuplicates > 0 || result.skeletonDuplicates > 0) {
    console.log(
      "STOP: duplicates found. Review the counts, get Shenick's OK, then run the " +
        "retire stage (scripts/retire-duplicates.ts) before the unique-index stage.",
    );
    process.exitCode = 2;
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
