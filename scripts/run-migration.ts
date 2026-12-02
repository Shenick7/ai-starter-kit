// Run the section-1 migration in stages. NOT run by this PR — it only exists
// as a file until Shenick approves the PR and the migration is triggered
// (manually, via the migrate-section-1 workflow).
//
//   DATABASE_URL_UNPOOLED=... npx tsx scripts/run-migration.ts --stage all --confirm yes
//   --stage schema   : add columns + new tables (migrate-section-1-schema.sql)
//   --stage backfill : backfill hashes + LSH, report duplicates, STOP if any
//                      (backfill-hashes.ts; it retires nothing)
//   --stage retire   : retire duplicates (retire-duplicates.ts). SEPARATE,
//                      explicitly confirmed stage: run it only after Shenick
//                      has OK'd the duplicate counts from the backfill.
//   --stage indexes  : unique indexes + LSH lookup (migrate-section-1-indexes.sql)
//   --stage all      : schema, then backfill, then indexes. If the backfill
//                      finds duplicates, the run STOPS before indexes; run
//                      the retire stage, then the indexes stage.
//
// CREATE INDEX CONCURRENTLY cannot run inside a transaction block, so every
// statement runs in its own transaction. The run prints SHOW max_connections
// first so the live connection limit is on the record.
//
// INVALID indexes: if a previous CREATE INDEX CONCURRENTLY failed, it leaves
// an INVALID index behind, and a later CREATE INDEX IF NOT EXISTS silently
// skips rebuilding it (the name already exists). Before the index stage, this
// runner drops any INVALID index named prompts_content_hash_uq,
// prompts_skeleton_hash_uq or prompt_lsh_lookup, so the build is retried.
// Check pg_index.indisvalid after the run to confirm all three are valid.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import postgres from "postgres";
import { runBackfill } from "./backfill-hashes";
import { runRetire } from "./retire-duplicates";
import { dbSslFor } from "../lib/ingest";

const here = dirname(fileURLToPath(import.meta.url));

const INDEX_NAMES = ["prompts_content_hash_uq", "prompts_skeleton_hash_uq", "prompt_lsh_lookup"];

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function databaseUrl(): string {
  return (
    process.env.DATABASE_URL_UNPOOLED ||
    process.env.DATABASE_URL_NON_POOLING ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    ""
  );
}

function splitStatements(text: string): string[] {
  // Strip -- comment lines FIRST. The file header is comments, so the first
  // chunk (comments + the ALTER TABLE) starts with "--"; dropping chunks
  // that start with "--" would silently drop the ALTER TABLE with it.
  // (No -- appears inside a string literal in these migration files.)
  const withoutComments = text
    .split("\n")
    .filter((line) => !line.trim().startsWith("--"))
    .join("\n");
  return withoutComments
    .split(/;\s*\n/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

// expectedCount is a guard: if the file gains or loses a statement without
// this number being updated, the run fails loudly instead of silently
// skipping a statement (which is how the ALTER TABLE was once dropped).
async function runSqlFile(sql: ReturnType<typeof postgres>, file: string, expectedCount: number): Promise<void> {
  const text = readFileSync(join(here, file), "utf8");
  const statements = splitStatements(text);
  if (statements.length !== expectedCount) {
    throw new Error(
      `${file}: expected ${expectedCount} statements, split produced ${statements.length}. ` +
        `If a statement was added or removed on purpose, update the expected count here.`,
    );
  }
  for (const statement of statements) {
    const first = statement.split("\n")[0].slice(0, 100);
    console.log(`-- ${first} ...`);
    await sql.unsafe(statement);
  }
  console.log(`ran ${statements.length} statements from ${file}`);
}

async function dropInvalidIndexes(sql: ReturnType<typeof postgres>): Promise<void> {
  const rows = await sql<{ indexrelid: string; indexname: string }[]>`
    select c.oid::text as indexrelid, c.relname as indexname
    from pg_index i join pg_class c on c.oid = i.indexrelid
    where c.relname = any(${INDEX_NAMES}) and not i.indisvalid
  `;
  for (const r of rows) {
    console.log(`dropping INVALID index ${r.indexname} so it can be rebuilt`);
    await sql.unsafe(`drop index if exists "${r.indexname}"`);
  }
  if (!rows.length) console.log("no INVALID section-1 indexes found");
}

async function checkIndexesValid(sql: ReturnType<typeof postgres>): Promise<void> {
  const rows = await sql<{ indexname: string; valid: boolean }[]>`
    select c.relname as indexname, i.indisvalid as valid
    from pg_index i join pg_class c on c.oid = i.indexrelid
    where c.relname = any(${INDEX_NAMES})
  `;
  for (const r of rows) {
    console.log(`index ${r.indexname}: valid=${r.valid}`);
    if (!r.valid) throw new Error(`index ${r.indexname} is INVALID after the build; drop it and re-run the index stage`);
  }
  const found = new Set(rows.map((r) => r.indexname));
  for (const name of INDEX_NAMES) {
    if (!found.has(name)) throw new Error(`index ${name} was not created`);
  }
}

async function main(): Promise<void> {
  const stage = arg("--stage") || "all";
  const confirm = arg("--confirm") || "";
  if (confirm !== "yes") {
    console.error('Refusing to run: pass --confirm yes. The migration changes the live database.');
    process.exit(1);
  }
  if (!["schema", "backfill", "retire", "indexes", "all"].includes(stage)) {
    console.error("--stage must be schema, backfill, retire, indexes, or all");
    process.exit(1);
  }
  const url = databaseUrl();
  if (!url) throw new Error("Set DATABASE_URL_UNPOOLED (the unpooled Neon URL) before migrating.");
  if (url.includes("-pooler.")) {
    throw new Error("The migration needs the unpooled URL; DDL/COPY cannot run through the pooler.");
  }
  const sql = postgres(url, { max: 1, prepare: false, ssl: dbSslFor(url), onnotice: () => {} });
  try {
    const [{ max_connections: maxConn }] = await sql<{ max_connections: string }[]>`show max_connections`;
    console.log(`live max_connections=${maxConn} (Neon direct-connection limit for this compute)`);
    if (stage === "schema" || stage === "all") {
      await runSqlFile(sql, "migrate-section-1-schema.sql", 5); // 1 ALTER TABLE + 4 CREATE TABLE
    }
    if (stage === "backfill" || stage === "all") {
      const result = await runBackfill();
      console.log(
        `backfill done updated=${result.updated} exact_duplicates=${result.exactDuplicates} skeleton_duplicates=${result.skeletonDuplicates}`,
      );
      if (result.exactDuplicates > 0 || result.skeletonDuplicates > 0) {
        console.log(
          "STOP: duplicates found. The backfill retired nothing. Review the counts, " +
            "get Shenick's OK, then run the retire stage (--stage retire --confirm yes), " +
            "then the indexes stage (--stage indexes --confirm yes).",
        );
        process.exit(2);
      }
    }
    if (stage === "retire") {
      const result = await runRetire();
      console.log(
        `retire done retired_exact=${result.retiredExact} retired_skeleton=${result.retiredSkeleton}`,
      );
    }
    if (stage === "indexes" || stage === "all") {
      await dropInvalidIndexes(sql);
      await runSqlFile(sql, "migrate-section-1-indexes.sql", 3); // 3 CREATE INDEX CONCURRENTLY
      await checkIndexesValid(sql);
    }
    console.log(`migration stage=${stage} done`);
  } finally {
    await sql.end({ timeout: 10 });
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
