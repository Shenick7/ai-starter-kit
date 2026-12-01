// 10,000 categories and 1,000,000 prompts in a local database.
// Does not use DATABASE_URL or production data.
//
//   npm run prompts:bench:categories

import { performance } from "node:perf_hooks";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import postgres from "postgres";
import { applyPromptSchema, refreshCategoryCounts } from "../lib/prompt-schema";
import { listChildCategories, listGroups, searchCategories } from "../lib/prompt-db";
import { listCategoryPage } from "../lib/prompt-db";
import { PROMPT_GROUPS } from "../lib/prompt-groups";

const CATEGORIES = Number(process.env.BENCH_CATEGORIES || 10_000);
const PROMPTS = Number(process.env.BENCH_ROWS || 1_000_000);

function copyField(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/\t/g, "\\t").replace(/\n/g, "\\n").replace(/\r/g, "\\r");
}

async function connect(): Promise<ReturnType<typeof postgres>> {
  const admin = postgres({ host: "/var/run/postgresql", database: "postgres", max: 1, onnotice: () => {} });
  await admin.unsafe("drop database if exists prompts_bench");
  await admin.unsafe("create database prompts_bench");
  await admin.end();
  return postgres({ host: "/var/run/postgresql", database: "prompts_bench", max: 1, onnotice: () => {} });
}

async function load(sql: ReturnType<typeof postgres>) {
  await applyPromptSchema(sql);
  for (const group of PROMPT_GROUPS) {
    await sql`
      insert into prompt_categories (slug, name, parent_slug, emoji, blurb, sort_order)
      values (${group.slug}, ${group.name}, ${null}, ${group.emoji}, ${group.blurb}, ${group.sort})
      on conflict (slug) do nothing
    `;
  }
  const catLines: string[] = [];
  for (let i = 0; i < CATEGORIES; i++) {
    const group = PROMPT_GROUPS[i % PROMPT_GROUPS.length].slug;
    const slug = `bench-cat-${i}`;
    const name = i === 4321 ? "zzunique category alpha" : `Bench category ${i}`;
    catLines.push([copyField(slug), copyField(name), copyField(group), "", `Blurb for category ${i}`, "0", "0", "0"].join("\t") + "\n");
  }
  const cats = await sql`copy prompt_categories (slug, name, parent_slug, emoji, blurb, prompt_count, free_count, sort_order) from stdin`.writable();
  await pipeline(Readable.from(catLines), cats);

  const started = performance.now();
  const batch = 20_000;
  for (let start = 0; start < PROMPTS; start += batch) {
    const end = Math.min(PROMPTS, start + batch);
    const lines: string[] = [];
    for (let n = start; n < end; n++) {
      const category = `bench-cat-${n % CATEGORIES}`;
      const sort = Math.floor(n / CATEGORIES) + 1;
      const free = sort <= 25 ? "true" : "false";
      lines.push([copyField(`bench-${n}`), copyField(category), copyField(`Synthetic prompt ${n}`), copyField(`Body ${n} in ${category}.`), "\\N", free, String(sort)].join("\t") + "\n");
    }
    const query = await sql`copy prompts (public_id, category, title, body, use_case, is_free, sort_key) from stdin`.writable();
    await pipeline(Readable.from(lines), query);
    if (end % 200_000 === 0 || end === PROMPTS) console.log(`loaded prompts ${end}`);
  }
  console.log(`copy prompts in ${((performance.now() - started) / 1000).toFixed(1)}s`);
  await refreshCategoryCounts(sql);
  await sql.unsafe("analyze prompts");
  await sql.unsafe("analyze prompt_categories");
}

function percentile(samples: number[], q: number): number {
  const sorted = [...samples].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(q * (sorted.length - 1)))];
}

async function time(label: string, fn: () => Promise<unknown>, n = 20) {
  const samples: number[] = [];
  for (let i = 0; i < n; i++) {
    const t = performance.now();
    await fn();
    samples.push(performance.now() - t);
  }
  const p95 = percentile(samples, 0.95);
  console.log(`${label} p50=${percentile(samples, 0.5).toFixed(2)}ms p95=${p95.toFixed(2)}ms max=${Math.max(...samples).toFixed(2)}ms`);
  if (p95 > 50) throw new Error(`${label} p95 is over 50ms`);
}

async function main() {
  const sql = await connect();
  try {
    await load(sql);
    const [{ categories }] = await sql<{ categories: number }[]>`select count(*)::int as categories from prompt_categories where parent_slug is not null`;
    const [{ prompts }] = await sql<{ prompts: string }[]>`select count(*)::text as prompts from prompts`;
    if (categories !== CATEGORIES) throw new Error(`expected ${CATEGORIES} categories, found ${categories}`);
    if (Number(prompts) !== PROMPTS) throw new Error(`expected ${PROMPTS} prompts, found ${prompts}`);
    const group = PROMPT_GROUPS[0].slug;
    const groups = await listGroups(sql);
    if (!groups.length) throw new Error("no groups");
    const first = await listChildCategories(sql, group, null);
    if (first.categories.length !== 24 || !first.nextCursor) throw new Error("category list page was not full");
    const found = await searchCategories(sql, "zzunique category");
    if (!found.some((c) => c.slug === "bench-cat-4321")) throw new Error("category search missed the needle");
    const page = await listCategoryPage(sql, "bench-cat-10", null);
    if (!page.prompts.length) throw new Error("category prompt page was empty");
    await time("category groups", () => listGroups(sql));
    await time("category list page", () => listChildCategories(sql, group, null));
    await time("category list deep", () => listChildCategories(sql, group, "bench-cat-4000"));
    await time("category search", () => searchCategories(sql, "zzunique"));
    await time("category prompt page", () => listCategoryPage(sql, "bench-cat-10", null));
    console.log("category bench ok");
  } finally {
    await sql.end({ timeout: 10 });
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
