import { NextResponse } from "next/server";
import { hasDb, sql } from "@/lib/db";

export const dynamic = "force-dynamic";

// Temporary read-only plan check for the masons walk versus the GIN lookup.
// Preview only. Returns plans, not connection strings or prompt text.
const PLANS = {
  walk: `
    explain (analyze, buffers)
    select id from prompts
    where not retired
      and category in (
        select slug from prompt_categories
        where parent_slug is not null and prompt_count >= 1025 and free_count >= 25
      )
      and search_vector @@ to_tsquery('simple', 'masons:*')
    order by id
    limit 51
  `,
  fence: `
    explain (analyze, buffers)
    with matches as materialized (
      select id from prompts
      where not retired and search_vector @@ to_tsquery('simple', 'masons:*')
    )
    select id from prompts
    where id in (
      select id from matches
      where category in (
        select slug from prompt_categories
        where parent_slug is not null and prompt_count >= 1025 and free_count >= 25
      )
      order by id
      limit 51
    )
    order by id
  `,
  title: `
    explain (analyze, buffers)
    select id from prompts
    where is_free and not retired
      and category in (
        select slug from prompt_categories
        where parent_slug is not null and prompt_count >= 1025 and free_count >= 25
      )
      and title ilike '%masons%' escape '\\'
    order by id + 0
    limit 51
  `,
} as const;

export async function GET() {
  if (process.env.VERCEL_ENV === "production") {
    return NextResponse.json({ ok: false }, { status: 404 });
  }
  if (!hasDb()) return NextResponse.json({ ok: false, db: false });
  const pooled = /pooler/i.test(process.env.DATABASE_URL || "");
  const region = process.env.VERCEL_REGION || "";
  const db = sql();
  const out: Record<string, string> = {};
  for (const [name, statement] of Object.entries(PLANS)) {
    try {
      const rows = await db.begin(async (tx) => {
        await tx.unsafe("set local statement_timeout = '8000ms'");
        return tx.unsafe(statement);
      });
      out[name] = rows.map((row) => Object.values(row)[0]).join("\n");
    } catch (e) {
      out[name] = e instanceof Error ? e.message : "error";
    }
  }
  return NextResponse.json(
    { ok: true, pooled, region, plans: out },
    { headers: { "Cache-Control": "no-store" } },
  );
}
