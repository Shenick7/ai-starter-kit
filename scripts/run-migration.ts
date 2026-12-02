// Run the section-1 migration in stages. NOT run by this PR — it only exists
// as a file until Shenick approves the PR and the migration is triggered
// (manually, via the migrate-section-1 workflow).
//
//   DATABASE_URL_UNPOOLED=... npx tsx scripts/run-migration.ts --stage all --confirm yes
//   --stage schema   : add columns + new tables (migrate-section-1-schema.sql)
//   --stage backfill : backfill hashes + LSH for existing rows (backfill-hashes.ts)
//   --stage indexes  : unique indexes + LSH lookup (migrate-section-1-indexes.sql)
//   --stage all      : schema, then backfill, then indexes (in that order).
//
// CREATE INDEX CONCURRENTLY cannot run inside a transaction block, so every
// statement runs in its own transaction. The run prints SHOW max_connections
// first so the live connection limit is on the record.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import postgres from "postgres";
import { runBackfill } from "./backfill-hashes";

const here = dirname(fileURLToPath(import.meta.url));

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
  return text
    .split(/;\s*\n/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !s.startsWith("--") && s !== ";");
}

async function runSqlFile(sql: ReturnType<typeof postgres>, file: string): Promise<void> {
  const text = readFileSync(join(here, file), "utf8");
  const statements = splitStatements(text);
  for (const statement of statements) {
    const first = statement.split("\n")[0].slice(0, 100);
    console.log(`-- ${first} ...`);
    await sql.unsafe(statement);
  }
  console.log(`ran ${statements.length} statements from ${file}`);
}

async function main(): Promise<void> {
  const stage = arg("--stage") || "all";
  const confirm = arg("--confirm") || "";
  if (confirm !== "yes") {
    console.error('Refusing to run: pass --confirm yes. The migration changes the live database.');
    process.exit(1);
  }
  if (!["schema", "backfill", "indexes", "all"].includes(stage)) {
    console.error("--stage must be schema, backfill, indexes, or all");
    process.exit(1);
  }
  const url = databaseUrl();
  if (!url) throw new Error("Set DATABASE_URL_UNPOOLED (the unpooled Neon URL) before migrating.");
  if (url.includes("-pooler.")) {
    throw new Error("The migration needs the unpooled URL; DDL/COPY cannot run through the pooler.");
  }
  const sql = postgres(url, { max: 1, prepare: false, ssl: "require", onnotice: () => {} });
  try {
    const [{ max_connections: maxConn }] = await sql<{ max_connections: string }[]>`show max_connections`;
    console.log(`live max_connections=${maxConn} (Neon direct-connection limit for this compute)`);
    if (stage === "schema" || stage === "all") {
      await runSqlFile(sql, "migrate-section-1-schema.sql");
    }
    if (stage === "backfill" || stage === "all") {
      const result = await runBackfill();
      console.log(`backfill done updated=${result.updated} duplicates=${result.duplicates}`);
      if (result.duplicates > 0) {
        console.error(
          "Exact duplicates exist. Retire them (publishing brief section G) before the unique-index stage, " +
            "or the prompts_content_hash_uq build will fail.",
        );
        if (stage === "all") process.exit(2);
      }
    }
    if (stage === "indexes" || stage === "all") {
      await runSqlFile(sql, "migrate-section-1-indexes.sql");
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
