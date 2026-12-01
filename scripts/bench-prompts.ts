// Load 1,000,000 synthetic prompts into a local Postgres database and time
// the same keyset listing and search queries the site uses.
//
//   createdb prompts_bench   # or let this script create it on a local socket
//   npm run prompts:bench
//
// BENCH_ROWS overrides the row count. BENCH_URL overrides the connection string.
// This does not touch the site's DATABASE_URL.

import { performance } from "node:perf_hooks";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import postgres from "postgres";
import { PROMPT_CATEGORIES } from "../lib/prompt-categories";
import { applyPromptSchema } from "../lib/prompt-schema";
import { encodeCursor } from "../lib/prompt-cursor";
import { listCategoryPage, searchPromptPage } from "../lib/prompt-db";

const ROWS = Number(process.env.BENCH_ROWS || 1_000_000);
const CATS = PROMPT_CATEGORIES.map((c) => c.slug);

function copyField(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/\t/g, "\\t").replace(/\n/g, "\\n").replace(/\r/g, "\\r");
}

function line(n: number): string {
  const category = CATS[n % CATS.length];
  const sort = Math.floor(n / CATS.length) + 1;
  const token = n % 1000 === 0 ? "zzuniquealpha" : "commonword";
  const title = `Synthetic prompt ${n} ${token}`;
  const body = `Load test prompt ${n} in ${category}. ${token} is indexed so a selective search and a common-word search can both be timed.`;
  return [copyField(`bench-${n}`), copyField(category), copyField(title), copyField(body), "\\N", "true", String(sort)].join("\t") + "\n";
}

async function connect(): Promise<ReturnType<typeof postgres>> {
  if (process.env.BENCH_URL) {
    return postgres(process.env.BENCH_URL, { max: 1, prepare: false, ssl: false });
  }
  const admin = postgres({ host: "/var/run/postgresql", database: "postgres", max: 1, onnotice: () => {} });
  await admin.unsafe("drop database if exists prompts_bench");
  await admin.unsafe("create database prompts_bench");
  await admin.end();
  return postgres({ host: "/var/run/postgresql", database: "prompts_bench", max: 1, onnotice: () => {} });
}

async function load(sql: ReturnType<typeof postgres>) {
  await sql.unsafe(`create table if not exists prompts (
    id bigint generated always as identity primary key,
    public_id text not null unique,
    category text not null,
    title text not null,
    body text not null,
    use_case text,
    is_free boolean not null default false,
    sort_key integer not null,
    search_vector tsvector generated always as (
      to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(body, ''))
    ) stored
  )`);
  const started = performance.now();
  const batch = 20_000;
  for (let start = 0; start < ROWS; start += batch) {
    const end = Math.min(ROWS, start + batch);
    const lines: string[] = [];
    for (let n = start; n < end; n++) lines.push(line(n));
    const query = await sql`copy prompts (public_id, category, title, body, use_case, is_free, sort_key) from stdin`.writable();
    await pipeline(Readable.from(lines), query);
    if (end % 200_000 === 0 || end === ROWS) console.log(`loaded ${end}`);
  }
  console.log(`copy ${ROWS} rows in ${((performance.now() - started) / 1000).toFixed(1)}s`);
  const indexed = performance.now();
  await applyPromptSchema(sql);
  await sql.unsafe("analyze prompts");
  console.log(`indexes + analyze in ${((performance.now() - indexed) / 1000).toFixed(1)}s`);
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
  console.log(`${label} p50=${percentile(samples, 0.5).toFixed(2)}ms p95=${percentile(samples, 0.95).toFixed(2)}ms max=${Math.max(...samples).toFixed(2)}ms`);
  if (percentile(samples, 0.95) > 200) {
    throw new Error(`${label} p95 is over 200ms`);
  }
}

async function explain(sql: ReturnType<typeof postgres>, statement: string) {
  const rows = await sql.unsafe(`explain (analyze, buffers) ${statement}`);
  const text = rows.map((r: { "QUERY PLAN": string }) => r["QUERY PLAN"]).join("\n");
  console.log(text);
  if (/Seq Scan on prompts/.test(text)) throw new Error("query planned a sequential scan");
}

async function main() {
  const sql = await connect();
  try {
    await load(sql);
    const [{ n }] = await sql<{ n: string }[]>`select count(*)::text as n from prompts`;
    if (Number(n) !== ROWS) throw new Error(`expected ${ROWS} rows, found ${n}`);
    const category = CATS[0];
    await explain(sql, `select id from prompts where category = '${category}' and is_free order by sort_key, id limit 26`);
    await explain(sql, `select id from prompts where is_free and search_vector @@ to_tsquery('simple', 'zzuniquealpha:*') order by id limit 26`);
    await explain(sql, `select id from prompts where is_free and search_vector @@ to_tsquery('simple', 'commonword:*') order by id limit 26`);

    const first = await listCategoryPage(sql, category, null);
    if (first.prompts.length !== 25 || !first.nextCursor) throw new Error("first category page was not a full page");
    const [{ inCategory }] = await sql<{ inCategory: number }[]>`
      select count(*)::int as "inCategory" from prompts where category = ${category} and is_free
    `;
    const offset = Math.max(0, Math.min(inCategory - 2, 5000));
    const deepKey = await sql<{ sort_key: number; id: string }[]>`
      select sort_key, id::text as id from prompts
      where category = ${category} and is_free
      order by sort_key, id
      offset ${offset} limit 1
    `;
    const deepCursor = encodeCursor({ k: deepKey[0].sort_key, i: String(deepKey[0].id) });
    await time("category page 1", () => listCategoryPage(sql, category, null));
    await time("category deep keyset", () => listCategoryPage(sql, category, deepCursor));
    const selective = await searchPromptPage(sql, "zzuniquealpha", null, { trigram: true });
    if (!selective.prompts.length) throw new Error("selective search returned nothing");
    await time("search selective token", () => searchPromptPage(sql, "zzuniquealpha", null, { trigram: true }));
    await time("search common word", () => searchPromptPage(sql, "commonword", null, { trigram: true }));
    await time("search title substring", () => searchPromptPage(sql, "zzunique", null, { trigram: true }));
    console.log("bench ok");
  } finally {
    await sql.end({ timeout: 10 });
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
