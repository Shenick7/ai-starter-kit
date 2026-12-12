// Bulk-load prompts into Postgres.
//
//   npm run prompts:import -- --from-source
//   npm run prompts:import -- --file prompts.jsonl
//   npm run prompts:import -- --file prompts.csv --fast
//
// Use the unpooled Neon URL in DATABASE_URL_NON_POOLING.
// COPY does not run through the transaction-mode pooler. The site itself keeps
// using the pooled DATABASE_URL.
//
// Input is JSONL (one JSON object per line) or CSV with a header row.
// JSONL fields: id, category, title, text, free, sort, useCase.
// "body" is accepted as an alias of text, "is_free" of free, "sort_key" of sort.
// free defaults to true when sort is 1–25. Unknown category slugs are stored
// and reported; a public category page also needs an entry in lib/prompt-categories.ts.
//
// --fast drops the search and listing indexes during the load and rebuilds
// them at the end. Use it for the first multi-million-row import.
// --limit N stops after N accepted rows (for a smoke test).
// --dry-run parses and counts, and does not connect.

import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import readline from "node:readline";
import postgres from "postgres";
import { applyPromptSchema, refreshCategoryCounts, refreshPromptStats } from "../lib/prompt-schema";
import { groupBySlug, groupForSlug, groupOverride } from "../lib/prompt-groups";
import { loadAllSourcePrompts, readRegisteredCategories, sortKeyOf } from "./source-catalog";

type InRow = {
  id: string;
  category: string;
  title: string;
  text: string;
  useCase: string | null;
  free: boolean;
  sort: number;
  categoryName?: string;
  groupSlug?: string;
  groupName?: string;
  emoji?: string;
  blurb?: string;
};

const ID_RE = /^[a-z0-9-]{1,120}$/;
const CAT_RE = /^[a-z0-9-]{1,80}$/;
const KNOWN = new Set(readRegisteredCategories().categories.map((c) => c.slug));
const BATCH = 5_000;

// Group slugs renamed in the Travel/Health fix (PR #14) and the Sports fix
// (PR #23): "travel" is a category slug, so the group is "travel-trips";
// same for "health", and "sports" is a category slug, so the group is
// "sports-fitness". Old import files may still send group "travel", "health"
// or "sports" — map them so a later import cannot set parent_slug back to
// the old slugs and undo the fix.
const LEGACY_GROUP_SLUGS: Record<string, string> = {
  travel: "travel-trips",
  health: "health-body",
  sports: "sports-fitness",
};

function canonicalGroupSlug(slug: string): string {
  return LEGACY_GROUP_SLUGS[slug] ?? slug;
}

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}
function flag(name: string): boolean {
  return process.argv.includes(name);
}

function copyField(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/\t/g, "\\t").replace(/\n/g, "\\n").replace(/\r/g, "\\r");
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; }
        else quoted = false;
      } else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (ch !== "\r") cell += ch;
  }
  if (cell.length || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.length > 0));
}

function asBool(value: unknown, sort: number): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const v = value.trim().toLowerCase();
    if (v === "true" || v === "1" || v === "yes") return true;
    if (v === "false" || v === "0" || v === "no") return false;
  }
  return sort > 0 && sort <= 25;
}

function normalize(raw: Record<string, unknown>, line: number): InRow {
  const id = String(raw.id ?? raw.public_id ?? "").trim();
  const category = String(raw.category ?? "").trim();
  const title = String(raw.title ?? "").trim();
  const text = String(raw.text ?? raw.body ?? "");
  const useRaw = raw.useCase ?? raw.use_case;
  const sortRaw = raw.sort ?? raw.sort_key ?? id.split("-").pop();
  const sort = Number(sortRaw);
  if (!ID_RE.test(id)) throw new Error(`line ${line}: id must be 1–120 characters of a-z, 0-9 and hyphen`);
  if (!CAT_RE.test(category)) throw new Error(`line ${line}: category must be a slug`);
  if (!title || title.length > 500) throw new Error(`line ${line}: title is required and must be under 500 characters`);
  if (!text.trim() || text.length > 100_000) throw new Error(`line ${line}: text is required and must be under 100,000 characters`);
  if (!Number.isInteger(sort) || sort < 0 || sort > 2_000_000_000) throw new Error(`line ${line}: sort must be an integer`);
  const useCase = useRaw == null || useRaw === "" ? null : String(useRaw).slice(0, 500);
  const groupSlug = String(raw.group ?? raw.groupSlug ?? "").trim();
  const groupName = String(raw.groupName ?? raw.group_name ?? "").trim();
  const categoryName = String(raw.categoryName ?? raw.category_name ?? "").trim();
  const emoji = String(raw.emoji ?? "").trim();
  const blurb = String(raw.blurb ?? "").trim();
  return {
    id, category, title, text, useCase, free: asBool(raw.free ?? raw.is_free, sort), sort,
    ...(categoryName ? { categoryName } : {}),
    ...(groupSlug ? { groupSlug } : {}),
    ...(groupName ? { groupName } : {}),
    ...(emoji ? { emoji } : {}),
    ...(blurb ? { blurb } : {}),
  };
}

async function* fromSource(limit: number): AsyncGenerator<InRow> {
  const registered = readRegisteredCategories();
  const knownBySlug = new Map(registered.categories.map((c) => [c.slug, c]));
  const freePerCategory = registered.freePerCategory;
  const prompts = await loadAllSourcePrompts();
  let n = 0;
  for (const prompt of prompts) {
    if (limit && n >= limit) return;
    n++;
    const sort = sortKeyOf(prompt.id);
    const known = knownBySlug.get(prompt.category);
    const group = groupForSlug(prompt.category);
    yield {
      id: prompt.id,
      category: prompt.category,
      title: prompt.title,
      text: prompt.text,
      useCase: prompt.useCase ?? null,
      free: sort > 0 && sort <= freePerCategory,
      sort,
      categoryName: known?.label,
      emoji: known?.emoji,
      blurb: known?.blurb,
      groupSlug: group.slug,
      groupName: group.name,
    };
  }
}

async function* fromFile(file: string, limit: number): AsyncGenerator<InRow> {
  const jsonl = file.endsWith(".jsonl") || file.endsWith(".ndjson");
  if (jsonl) {
    const rl = readline.createInterface({ input: createReadStream(file), crlfDelay: Infinity });
    let lineNo = 0;
    let n = 0;
    for await (const line of rl) {
      lineNo++;
      if (!line.trim()) continue;
      if (limit && n >= limit) return;
      try {
        yield normalize(JSON.parse(line) as Record<string, unknown>, lineNo);
        n++;
      } catch (e) {
        yield { error: (e as Error).message } as unknown as InRow;
      }
    }
    return;
  }
  const text = await new Promise<string>((resolve, reject) => {
    const chunks: Buffer[] = [];
    const stream = createReadStream(file);
    stream.on("data", (c) => chunks.push(c as Buffer));
    stream.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    stream.on("error", reject);
  });
  const rows = parseCsv(text);
  if (!rows.length) return;
  const header = rows[0].map((h) => h.trim());
  for (let i = 1; i < rows.length; i++) {
    if (limit && i > limit) return;
    const rec: Record<string, unknown> = {};
    header.forEach((key, idx) => { rec[key] = rows[i][idx] ?? ""; });
    yield normalize(rec, i + 1);
  }
}

function databaseUrl(): string {
  return process.env.DATABASE_URL_NON_POOLING
    || process.env.DATABASE_URL_UNPOOLED
    || process.env.POSTGRES_URL_NON_POOLING
    || process.env.DATABASE_URL
    || process.env.POSTGRES_URL
    || "";
}

async function flush(sql: ReturnType<typeof postgres>, batch: InRow[]) {
  const seen = new Map<string, InRow>();
  for (const row of batch) seen.set(row.id, row);
  const lines = [...seen.values()].map((row) => [
    copyField(row.id),
    copyField(row.category),
    copyField(row.title),
    copyField(row.text),
    row.useCase == null ? "\\N" : copyField(row.useCase),
    row.free ? "true" : "false",
    String(row.sort),
  ].join("\t") + "\n");
  await sql`truncate prompt_import`;
  const query = await sql`copy prompt_import (public_id, category, title, body, use_case, is_free, sort_key) from stdin`.writable();
  await pipeline(Readable.from(lines), query);
  await sql`
    insert into prompts (public_id, category, title, body, use_case, is_free, sort_key)
    select public_id, category, title, body, use_case, is_free, sort_key from prompt_import
    on conflict (public_id) do update set
      category = excluded.category,
      title = excluded.title,
      body = excluded.body,
      use_case = excluded.use_case,
      is_free = excluded.is_free,
      sort_key = excluded.sort_key
  `;
}

async function ensureCategories(sql: ReturnType<typeof postgres>, rows: InRow[]) {
  const metas = new Map<string, InRow>();
  for (const row of rows) if (!metas.has(row.category)) metas.set(row.category, row);
  const groups = new Map<string, { slug: string; name: string; emoji: string; blurb: string; sort: number }>();
  for (const row of metas.values()) {
    const slug = canonicalGroupSlug(groupOverride(row.category)?.slug || row.groupSlug || groupForSlug(row.category).slug);
    const known = groupBySlug(slug) || groupForSlug(row.category);
    // A reviewed group comes with its own name; a source row's group name
    // only describes the group that row named.
    const name = groupOverride(row.category) ? known.name : row.groupName || known.name;
    groups.set(slug, { slug, name, emoji: known.emoji, blurb: known.blurb, sort: known.sort });
  }
  for (const group of groups.values()) {
    await sql`
      insert into prompt_categories (slug, name, parent_slug, emoji, blurb, sort_order)
      values (${group.slug}, ${group.name}, ${null}, ${group.emoji}, ${group.blurb}, ${group.sort})
      on conflict (slug) do update set
        name = excluded.name,
        emoji = excluded.emoji,
        blurb = excluded.blurb,
        sort_order = excluded.sort_order
    `;
  }
  for (const row of metas.values()) {
    const group = canonicalGroupSlug(groupOverride(row.category)?.slug || row.groupSlug || groupForSlug(row.category).slug);
    const name = row.categoryName || row.category;
    await sql`
      insert into prompt_categories (slug, name, parent_slug, emoji, blurb, sort_order)
      values (${row.category}, ${name}, ${group}, ${row.emoji || ""}, ${row.blurb || ""}, 0)
      on conflict (slug) do update set
        name = excluded.name,
        parent_slug = excluded.parent_slug,
        emoji = case when excluded.emoji = '' then prompt_categories.emoji else excluded.emoji end,
        blurb = case when excluded.blurb = '' then prompt_categories.blurb else excluded.blurb end
    `;
  }
}

async function main() {
  const file = arg("--file");
  const fromSourceFlag = flag("--from-source");
  const limit = Number(arg("--limit") || 0);
  const dry = flag("--dry-run");
  const fast = flag("--fast");
  if (!file && !fromSourceFlag) {
    console.error("Usage: npm run prompts:import -- --from-source | --file <prompts.jsonl|prompts.csv> [--fast] [--limit N] [--dry-run]");
    process.exit(1);
  }
  if (file && fromSourceFlag) {
    console.error("Pass either --from-source or --file, not both.");
    process.exit(1);
  }

  const unknown = new Set<string>();
  let accepted = 0;
  let skipped = 0;
  const samples: string[] = [];
  const rows = fromSourceFlag ? fromSource(limit) : fromFile(file!, limit);

  if (dry) {
    for await (const row of rows) {
      accepted++;
      if (!KNOWN.has(row.category)) unknown.add(row.category);
    }
    console.log(`dry-run accepted=${accepted} unknown_categories=${[...unknown].join(",") || "none"}`);
    return;
  }

  const url = databaseUrl();
  if (!url) {
    console.error("Set DATABASE_URL_NON_POOLING (the unpooled Neon URL) before importing.");
    process.exit(1);
  }
  if (url.includes("-pooler.")) {
    console.warn("This URL looks like a pooled Neon host. COPY needs the unpooled URL in DATABASE_URL_NON_POOLING.");
  }
  const local = url.includes("localhost") || url.includes("127.0.0.1") || url.includes("/var/run/postgresql");
  const sql = postgres(url, {
    max: 1,
    prepare: false,
    ssl: local ? false : "require",
    onnotice: () => {},
  });
  try {
    await applyPromptSchema(sql);
    if (fast) {
      await sql.unsafe("drop index if exists prompts_category_sort_idx");
      await sql.unsafe("drop index if exists prompts_search_idx");
      await sql.unsafe("drop index if exists prompts_title_trgm_idx");
    }
    await sql.unsafe(`create temp table if not exists prompt_import (
      public_id text, category text, title text, body text, use_case text, is_free boolean, sort_key integer
    )`);
    let batch: InRow[] = [];
    const seenCategories: InRow[] = [];
    const seenSlugs = new Set<string>();
    const source = fromSourceFlag ? fromSource(limit) : fromFile(file!, limit);
    for await (const row of source) {
      if ("error" in row && typeof (row as { error?: string }).error === "string" && !row.id) {
        skipped++;
        if (samples.length < 20) samples.push((row as { error: string }).error);
        continue;
      }
      if (!KNOWN.has(row.category)) unknown.add(row.category);
      if (!seenSlugs.has(row.category)) {
        seenSlugs.add(row.category);
        seenCategories.push(row);
      }
      batch.push(row);
      accepted++;
      if (batch.length >= BATCH) {
        await flush(sql, batch);
        batch = [];
        console.log(`imported ${accepted}`);
      }
    }
    if (batch.length) await flush(sql, batch);
    await ensureCategories(sql, seenCategories);
    await refreshCategoryCounts(sql);
    if (fast) await applyPromptSchema(sql);
    await sql.unsafe("analyze prompts");
    const stats = await refreshPromptStats(sql);
    console.log(`done accepted=${accepted} skipped=${skipped} total=${stats.total} free=${stats.free}`);
    if (unknown.size) console.log(`categories not on the site yet: ${[...unknown].join(", ")}`);
    if (samples.length) console.log(samples.join("\n"));
    if (skipped) process.exitCode = 1;
  } finally {
    await sql.end({ timeout: 10 });
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
