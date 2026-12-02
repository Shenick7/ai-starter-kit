// Export the free, public, non-retired prompts to local JSON Lines and CSV
// (GAI-2). LOCAL ONLY — the output files are never committed or published.
//
// Only free (is_free = true) and non-retired (retired = false) prompts are
// included. Paid prompts are never in the output.
//
//   DATABASE_URL_UNPOOLED=<unpooled Neon URL> npx tsx scripts/export-open-dataset.ts [--out dataset/out]
//
// Columns: public_id, category_slug, category_title, prompt_text, created.
// "created" is the YYYY-MM-DD date of the prompts.created_at timestamp.
// The output is ordered by category, then sort_key, then id, so re-runs are
// byte-identical for the same database state.
//
// READ-ONLY: the select runs inside BEGIN READ ONLY ... ROLLBACK on one
// reserved connection. After writing, the script verifies the row count
// against an independent count of free, non-retired prompts and exits
// non-zero on any mismatch.

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import postgres from "postgres";
import { dbSslFor } from "../lib/ingest";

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

type ExportRow = {
  public_id: string;
  category_slug: string;
  category_title: string | null;
  prompt_text: string;
  created: string;
  sort_key: number;
  is_free: boolean;
  retired: boolean;
};

function csvCell(value: string): string {
  return /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

async function main(): Promise<void> {
  const outDir = arg("--out") || "dataset/out";
  const url = databaseUrl();
  if (!url) {
    throw new Error("Set DATABASE_URL_UNPOOLED (the unpooled Neon URL) before exporting.");
  }
  const sql = postgres(url, {
    max: 1,
    prepare: false,
    ssl: dbSslFor(url),
    onnotice: () => {},
  });
  try {
    const reserved = await sql.reserve();
    let rows: ExportRow[];
    let freeCount = 0;
    try {
      await reserved.unsafe("BEGIN READ ONLY");
      try {
        rows = await reserved<ExportRow[]>`
          select p.public_id,
                 p.category as category_slug,
                 c.name as category_title,
                 p.body as prompt_text,
                 to_char(p.created_at, 'YYYY-MM-DD') as created,
                 p.sort_key, p.is_free, p.retired
          from prompts p
          left join prompt_categories c on c.slug = p.category
          where p.is_free and not p.retired
          order by p.category, p.sort_key, p.id
        `;
        const [{ n }] = await reserved<{ n: string }[]>`
          select count(*)::text as n from prompts where is_free and not retired
        `;
        freeCount = Number(n);
      } finally {
        await reserved.unsafe("ROLLBACK");
      }
    } finally {
      reserved.release();
    }

    // Guards: every fetched row must be free and non-retired by construction.
    const bad = rows.filter((r) => !r.is_free || r.retired);
    if (bad.length > 0) {
      throw new Error(`export guard: ${bad.length} fetched rows are not free/non-retired; refusing to write.`);
    }
    const sortKeys = rows.map((r) => r.sort_key);
    const minSort = sortKeys.length ? Math.min(...sortKeys) : 0;
    const maxSort = sortKeys.length ? Math.max(...sortKeys) : 0;

    await mkdir(outDir, { recursive: true });
    const jsonl = rows
      .map((r) =>
        JSON.stringify({
          public_id: r.public_id,
          category_slug: r.category_slug,
          category_title: r.category_title ?? r.category_slug,
          prompt_text: r.prompt_text,
          created: r.created,
        }),
      )
      .join("\n");
    const csvHeader = "public_id,category_slug,category_title,prompt_text,created";
    const csvLines = rows.map((r) =>
      [
        csvCell(r.public_id),
        csvCell(r.category_slug),
        csvCell(r.category_title ?? r.category_slug),
        csvCell(r.prompt_text),
        csvCell(r.created),
      ].join(","),
    );
    await writeFile(path.join(outDir, "prompts.jsonl"), jsonl.length ? `${jsonl}\n` : "", "utf8");
    await writeFile(path.join(outDir, "prompts.csv"), `${csvHeader}\n${csvLines.join("\n")}\n`, "utf8");

    const match = rows.length === freeCount;
    console.log(`export: rows_written=${rows.length} independent_free_count=${freeCount} match=${match ? "yes" : "NO"}`);
    console.log(`export: sort_key_range=${minSort}..${maxSort} categories=${new Set(rows.map((r) => r.category_slug)).size}`);
    console.log(`export: wrote ${path.join(outDir, "prompts.jsonl")} and ${path.join(outDir, "prompts.csv")} (local only, not committed)`);
    if (!match) {
      throw new Error(
        `export verification failed: wrote ${rows.length} rows but the independent free, non-retired count is ${freeCount}.`,
      );
    }
  } finally {
    await sql.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
