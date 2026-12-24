import postgres from "postgres";
import { unstable_cache } from "next/cache";
import { TOOLS, AFFILIATE_URLS, type Tool, type Verdict } from "./tools";
import { isConnectionFailure } from "./db-errors";
import { applyListingCorrection } from "./listing-corrections";

// The app should use Neon's pooled URL (host contains "pooler"). The import
// script uses the unpooled URL on purpose. COPY cannot run through the pooler.
function pickDatabaseUrl(): string {
  const named = [process.env.DATABASE_URL, process.env.POSTGRES_URL, process.env.POSTGRES_PRISMA_URL].filter((v): v is string => Boolean(v));
  return named.find((v) => /pooler/i.test(v)) || named[0] || "";
}
const url = pickDatabaseUrl();
const g = globalThis as unknown as { _sql?: ReturnType<typeof postgres>; _ready?: Promise<void> };

export const hasDb = () => Boolean(url);

export function sql() {
  if (!url) throw new Error("DATABASE_URL not set");
  if (!g._sql) g._sql = postgres(url, { max: Number(process.env.PG_MAX || 3), idle_timeout: 20, prepare: false, ssl: url.includes("localhost") || url.includes("127.0.0.1") ? false : "require" });
  return g._sql;
}

const SCHEMA = `
create table if not exists entries (
  id serial primary key, slug text unique not null, name text not null, url text not null,
  categories text[] not null default '{}', tagline text not null default '', what text not null default '',
  start jsonb not null default '[]', free_plan text not null default '', verdict text not null default 'mostly',
  verdict_note text not null default '', source_url text not null default '', affiliate_url text,
  pick boolean not null default false, status text not null default 'published', created_at timestamptz not null default now());
create table if not exists submissions (
  id serial primary key, name text not null, url text not null, category text, tagline text, free_plan text,
  submitter_email text, ip_hash text, status text not null default 'pending', created_at timestamptz not null default now(), reviewed_at timestamptz);
create table if not exists signups (
  id serial primary key, email text unique not null, source text, ip_hash text, resend_contact_id text, created_at timestamptz not null default now());
create table if not exists zero_result_searches (id serial primary key, query text not null, created_at timestamptz not null default now());
create table if not exists pageviews (id bigserial primary key, path text not null, referrer text, created_at timestamptz not null default now());
create index if not exists pageviews_created_idx on pageviews (created_at);
create table if not exists sponsor_weeks (
  id serial primary key, slot text not null default 'featured', sponsor_name text not null, entry_slug text, go_slug text unique,
  target_url text, headline text, week_start date not null, week_end date not null, price_inr integer not null default 2700,
  status text not null default 'booked', created_at timestamptz not null default now());
create table if not exists sponsor_clicks (id bigserial primary key, slug text not null, sponsor_week_id integer, referrer text, created_at timestamptz not null default now());
create table if not exists sponsor_inquiries (
  id serial primary key, name text not null, email text not null, company text, tool_url text, slot text, message text,
  ip_hash text, created_at timestamptz not null default now());
create table if not exists newsletter_sends (
  id serial primary key, issue_number integer not null unique, broadcast_id text, recipients integer not null default 0,
  sent_at timestamptz not null default now());
create table if not exists errors (id bigserial primary key, location text, message text, created_at timestamptz not null default now());
create table if not exists messages (
  id serial primary key, name text not null, email text not null, message text not null,
  ip_hash text, created_at timestamptz not null default now());
`;

export async function ready() {
  if (!hasDb()) return;
  if (!g._ready) {
    g._ready = (async () => {
      const db = sql();
      await db.unsafe(SCHEMA);
      const [{ n }] = await db`select count(*)::int as n from entries`;
      if (n === 0) await seedEntries();
      else {
        // Add tools that were added to the code after the first seed.
        // Existing rows are never changed here.
        const have = new Set((await db`select slug from entries`).map((r) => r.slug as string));
        const missing = TOOLS.filter((t) => !have.has(t.slug));
        if (missing.length) await seedEntries(missing);
      }
      // Sync affiliate URLs from code into the already-seeded DB. seedEntries()
      // only runs on an empty table and uses "on conflict do nothing", so a
      // link added later would never reach production without this step.
      // AFFILIATE_URLS is empty until the owner joins a programme and pastes
      // their own tracking link (see lib/tools.ts), so this is a no-op for now.
      for (const [slug, affiliateUrl] of Object.entries(AFFILIATE_URLS)) {
        await db`update entries set affiliate_url=${affiliateUrl} where slug=${slug}`;
      }
    })().catch((e) => { g._ready = undefined; throw e; });
  }
  return g._ready;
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
    await ready();
    const rows = await sql()`select * from entries where status='published' order by pick desc, name asc`;
    return rows.map(rowToEntry).map(applyListingCorrection);
  } catch (e) { await logError("getEntries", e); return TOOLS.map(applyListingCorrection); }
}

export async function getEntry(slug: string) {
  return (await getEntries()).find((e) => e.slug === slug);
}

export async function logError(location: string, e: unknown) {
  console.error(location, e);
  // A dead connection cannot record its own failure. Another query here
  // is what turns one CONNECT_TIMEOUT into a crashed pool.
  if (!hasDb() || isConnectionFailure(e)) return;
  try { await sql()`insert into errors (location, message) values (${location}, ${String((e as Error)?.message || e).slice(0, 2000)})`; } catch {}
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
