import postgres from "postgres";

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.error("no DATABASE_URL_UNPOOLED/DATABASE_URL");
  process.exit(1);
}
const sql = postgres(url, { max: 1, prepare: false, ssl: "require" });
try {
  const [prompts] = await sql`select count(*)::int as n from prompts`;
  const [stats] = await sql`select total_count::text as total, free_count::text as free from prompt_stats where id = 1`;
  const [child] = await sql`select count(*)::int as n from prompt_categories where parent_slug is not null`;
  const [parent] = await sql`select count(*)::int as n from prompt_categories where parent_slug is null`;
  const [totalCats] = await sql`select count(*)::int as n from prompt_categories`;
  console.log("prompts table rows:", prompts.n);
  console.log("prompt_stats total/free:", stats ? `${stats.total}/${stats.free}` : "NO ROW");
  console.log("prompt_categories child (parent not null):", child.n);
  console.log("prompt_categories parent (parent null):", parent.n);
  console.log("prompt_categories total rows:", totalCats.n);
  const sample = await sql`select slug, parent_slug, prompt_count, free_count from prompt_categories where parent_slug is not null order by slug limit 8`;
  console.log("sample child categories:", JSON.stringify(sample));
  const wave6 = await sql`select count(*)::int as n from prompts where category in ('cricket','novel-writing','leadership')`;
  console.log("wave6 sample prompts (cricket+novel-writing+leadership):", wave6.n);
  const maths = await sql`select count(*)::int as n from prompts where category = 'maths'`;
  console.log("maths prompts in DB:", maths.n);
} finally {
  await sql.end({ timeout: 10 });
}
