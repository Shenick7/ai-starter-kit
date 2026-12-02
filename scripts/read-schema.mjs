// Read-only schema introspection for the section-1 migration.
// Prints the live prompts/prompt_stats/prompt_categories schema, whether the
// section-1 tables/columns already exist, the existing prompts indexes, and
// SHOW max_connections (the Neon connection limit for this compute).
// No INSERT/UPDATE/DELETE, no schema change.
// Usage: DATABASE_URL_UNPOOLED=... node scripts/read-schema.mjs
import postgres from "postgres";

const sql = postgres(process.env.DATABASE_URL_UNPOOLED, { max: 1 });

const QUERIES = [
  ["max_connections", "show max_connections"],
  [
    "prompts columns",
    `select column_name, data_type, is_nullable, column_default
     from information_schema.columns where table_name = 'prompts'
     order by ordinal_position`,
  ],
  [
    "prompt_stats columns",
    `select column_name, data_type, is_nullable, column_default
     from information_schema.columns where table_name = 'prompt_stats'
     order by ordinal_position`,
  ],
  [
    "prompt_categories columns",
    `select column_name, data_type, is_nullable, column_default
     from information_schema.columns where table_name = 'prompt_categories'
     order by ordinal_position`,
  ],
  [
    "section-1 tables present",
    `select table_name from information_schema.tables
     where table_name in ('prompt_lsh','ingest_batches','category_quota','snapshots')
     order by table_name`,
  ],
  [
    "section-1 columns present on prompts",
    `select column_name from information_schema.columns
     where table_name = 'prompts'
     and column_name in ('content_hash','skeleton_hash','minhash','source_agent','batch_id','created_at','retired','retired_reason','retired_at')
     order by column_name`,
  ],
  [
    "prompts indexes",
    `select indexname, indexdef from pg_indexes where tablename = 'prompts' order by indexname`,
  ],
  [
    "prompt_stats row",
    `select id, total_count::text as total_count, free_count::text as free_count, updated_at from prompt_stats`,
  ],
  [
    "prompts count",
    `select count(*)::text as n from prompts`,
  ],
];

try {
  for (const [label, q] of QUERIES) {
    const rows = await sql.unsafe(q);
    console.log(`--- ${label} (${rows.length} rows) ---`);
    console.log(JSON.stringify(rows, null, 2));
  }
} finally {
  await sql.end();
}
