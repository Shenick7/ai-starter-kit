// Read-only diagnostic: run three SELECTs against prompt_categories and print
// the results to the log. No INSERT/UPDATE/DELETE, no schema change.
// Usage: DATABASE_URL_UNPOOLED=... node scripts/run-sql.mjs
import postgres from "postgres";

const sql = postgres(process.env.DATABASE_URL_UNPOOLED, { max: 1 });

const QUERIES = [
  "select parent_slug, count(*) from prompt_categories where parent_slug is not null group by 1 order by 2 desc",
  "select slug, name, parent_slug from prompt_categories where parent_slug is null order by sort_order",
  "select slug, name, parent_slug from prompt_categories where slug in ('travel','health')",
];

try {
  for (let i = 0; i < QUERIES.length; i++) {
    const rows = await sql.unsafe(QUERIES[i]);
    console.log(`--- QUERY ${i + 1} (${rows.length} rows) ---`);
    console.log(QUERIES[i]);
    console.log(JSON.stringify(rows, null, 2));
  }
} finally {
  await sql.end();
}
