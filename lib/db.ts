import postgres from "postgres";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { after } from "next/server";
import { TOOLS, type Tool, type Verdict } from "./tools";
import { isConnectionFailure } from "./db-errors";
import { applyListingCorrection } from "./listing-corrections";
import { DbUnavailableError } from "./db-unavailable";

// The app should use Neon's pooled URL (host contains "pooler"). The import
// script uses the unpooled URL on purpose. COPY cannot run through the pooler.
function pickDatabaseUrl(): string {
  const named = [process.env.DATABASE_URL, process.env.POSTGRES_URL, process.env.POSTGRES_PRISMA_URL].filter((v): v is string => Boolean(v));
  return named.find((v) => /pooler/i.test(v)) || named[0] || "";
}
const g = globalThis as unknown as { _sql?: ReturnType<typeof postgres> };

export const hasDb = () => Boolean(pickDatabaseUrl());

function isWorkerRuntime() {
  return process.env.CF_WORKER === "1" || typeof (globalThis as { WebSocketPair?: unknown }).WebSocketPair === "function";
}

function connect(url: string, max: number) {
  return postgres(url, {
    max,
    idle_timeout: isWorkerRuntime() ? 1 : 20,
    prepare: false,
    ssl: url.includes("localhost") || url.includes("127.0.0.1") ? false : "require",
  });
}

// Workers cannot reuse a postgres.js socket across requests. React cache()
// keeps one client for the current request; after() closes it.
const workerSql = cache(() => {
  const url = pickDatabaseUrl();
  if (!url) throw new Error("DATABASE_URL not set");
  const client = connect(url, 1);
  try {
    after(() => client.end({ timeout: 2 }).catch(() => undefined));
  } catch {
    // after() is unavailable outside a request, for example during scripts.
  }
  return client;
});

export function sql() {
  const url = pickDatabaseUrl();
  if (!url) throw new Error("DATABASE_URL not set");
  if (isWorkerRuntime()) return workerSql();
  if (!g._sql) g._sql = connect(url, Number(process.env.PG_MAX || 3));
  return g._sql;
}

// Request handlers must not CREATE TABLE or UPDATE rows. Schema changes
// belong in the migration scripts. This only checks that the database answers.
export async function ready() {
  if (!hasDb()) return;
  await sql()`select 1 as ok`;
}

export async function seedEntries(tools: Tool[] = TOOLS) {
  const db = sql();
  for (const t of tools) {
    await db`insert into entries (slug,name,url,categories,tagline,what,start,free_plan,verdict,verdict_note,source_url,pick)
      values (${t.slug},${t.name},${t.url},${t.categories},${t.tagline},${t.what},${db.json(t.start)},${t.freePlan},${t.verdict},${t.verdictNote},${t.sourceUrl},${!!t.pick})
      on conflict (slug) do nothing`;
  }
}

export type Entry = Tool & { affiliateUrl?: string | null };

function rowToEntry(r: any): Entry {
  return { slug: r.slug, name: r.name, url: r.url, categories: r.categories, tagline: r.tagline, what: r.what, start: r.start,
    freePlan: r.free_plan, verdict: r.verdict as Verdict, verdictNote: r.verdict_note, sourceUrl: r.source_url, pick: r.pick, affiliateUrl: r.affiliate_url };
}

export async function getEntries(): Promise<Entry[]> {
  if (!hasDb()) return TOOLS.map(applyListingCorrection);
  try {
    const rows = await sql()`select * from entries where status='published' order by pick desc, name asc`;
    return rows.map(rowToEntry).map(applyListingCorrection);
  } catch (e) {
    await logError("getEntries", e);
    throw new DbUnavailableError("getEntries failed");
  }
}

export async function getEntry(slug: string) {
  if (!hasDb()) return TOOLS.map(applyListingCorrection).find((e) => e.slug === slug);
  try {
    const rows = await sql()`select * from entries where slug=${slug} and status='published' limit 1`;
    return rows[0] ? applyListingCorrection(rowToEntry(rows[0])) : undefined;
  } catch (e) {
    await logError("getEntry", e);
    throw new DbUnavailableError("getEntry failed");
  }
}

export async function logError(location: string, e: unknown) {
  console.error(location, e);
  // Public reads must not INSERT. A failed connection also cannot record
  // its own failure without opening another doomed query.
  if (!hasDb() || isConnectionFailure(e) || isWorkerRuntime()) return;
}

export type ActiveSponsor = {
  id: number;
  slot: string;
  sponsor_name: string;
  entry_slug: string | null;
  go_slug: string | null;
  headline: string | null;
  target_url: string | null;
};

type SponsorSlot = "featured" | "newsletter" | "bar";

// One indexed read of a tiny table. Not ready(): that runs schema DDL and
// is the wrong thing to do on every page when the pool is already sick.
const loadActiveSponsor = unstable_cache(
  async (slot: SponsorSlot): Promise<ActiveSponsor | null> => {
    const db = sql();
    const rows = await db<ActiveSponsor[]>`
      select id, slot, sponsor_name, entry_slug, go_slug, headline, target_url
      from sponsor_weeks
      where slot = ${slot} and status in ('booked', 'live')
        and week_start <= current_date and week_end >= current_date
      order by week_start desc
      limit 1
    `;
    const row = rows[0];
    if (!row) return null;
    return {
      id: Number(row.id),
      slot: String(row.slot),
      sponsor_name: String(row.sponsor_name),
      entry_slug: row.entry_slug ?? null,
      go_slug: row.go_slug ?? null,
      headline: row.headline ?? null,
      target_url: row.target_url ?? null,
    };
  },
  ["active-sponsor-v1"],
  // The root layout reads this, so its revalidate caps every page on the
  // site (a data cache entry lowers the route's revalidate like a segment
  // does). At 300 it kept category pages at 5 minutes. Booking a sponsor
  // week revalidates the "sponsor" tag (app/api/admin/sponsors); a week
  // starting or ending on its own shows within 7 days.
  { revalidate: 604800, tags: ["sponsor"] },
);

// Per isolate. A hiccup returns null (the house ad) and does not open
// another connection to log it. The successful read stays in the data
// cache, so a later failure does not wipe a sponsor we already loaded.
let sponsorDownUntil = 0;

export async function activeSponsor(slot: SponsorSlot): Promise<ActiveSponsor | null> {
  if (!hasDb()) return null;
  if (Date.now() < sponsorDownUntil) return null;
  try {
    return await loadActiveSponsor(slot);
  } catch (e) {
    sponsorDownUntil = Date.now() + 30_000;
    console.error("activeSponsor", e);
    return null;
  }
}
