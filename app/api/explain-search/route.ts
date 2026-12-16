import { NextResponse } from "next/server";
import { hasDb, sql } from "@/lib/db";
import { searchPromptPage } from "@/lib/prompt-db";

export const dynamic = "force-dynamic";

const COLS = "id, public_id, category, title, body, use_case, sort_key";
const COMPLETE = `category in (select slug from prompt_categories where parent_slug is not null and prompt_count >= 1025 and free_count >= 25)`;

// Preview-only. Plans for the exact statements a single-word search sends.
// No connection string and no prompt text.
const WALK = `
  explain (analyze, buffers)
  select ${COLS} from prompts
  where not retired and ${COMPLETE}
    and search_vector @@ to_tsquery('simple', $1)
  order by id asc
  limit 51
`;

const FENCE = `
  explain (analyze, buffers)
  with matches as materialized (
    select id, category from prompts
    where not retired and search_vector @@ to_tsquery('simple', $1)
  )
  select ${COLS} from prompts
  where id in (
    select id from matches
    where ${COMPLETE}
    order by id asc
    limit 51
  )
  order by id asc
`;

function planText(rows: Record<string, unknown>[]): string {
  return rows.map((row) => String(Object.values(row)[0] ?? "")).join("\n");
}

async function explain(statement: string, tsquery: string): Promise<string> {
  const db = sql();
  try {
    const rows = await db.begin(async (tx) => {
      await tx.unsafe("set local statement_timeout = '20000ms'");
      return tx.unsafe(statement, [tsquery]);
    });
    return planText(rows as Record<string, unknown>[]);
  } catch (e) {
    return e instanceof Error ? e.message : "error";
  }
}

async function timePage(steady: boolean): Promise<{ ms: number; prompts?: number; timing?: string; error?: string }> {
  const db = sql();
  const started = Date.now();
  try {
    const page = await db.begin(async (tx) => {
      await tx.unsafe("set local statement_timeout = '1600ms'");
      return searchPromptPage(tx as unknown as ReturnType<typeof sql>, "masons", null, {
        trigram: true,
        ftsFence: false,
        ftsTimeoutMs: 1600,
        steadyTimeout: steady,
      });
    });
    const t = page.searchTiming;
    return {
      ms: Date.now() - started,
      prompts: page.prompts.length,
      timing: t ? `plan=${t.plan};fts=${t.ftsMs};title=${t.titleMs};category=${t.categoryMs}` : "",
    };
  } catch (e) {
    return { ms: Date.now() - started, error: e instanceof Error ? e.message : "error" };
  }
}

export async function GET() {
  if (process.env.VERCEL_ENV === "production") {
    return NextResponse.json({ ok: false }, { status: 404 });
  }
  if (!hasDb()) return NextResponse.json({ ok: false, db: false });
  const pooled = /pooler/i.test(process.env.DATABASE_URL || "");
  const region = process.env.VERCEL_REGION || "";
  const mainStyle = await timePage(false);
  const prStyle = await timePage(true);
  const walk = await explain(WALK, "masons:*");
  const fence = await explain(FENCE, "masons:*");
  const orWalk = await explain(WALK, "(masons:* | mason)");
  return NextResponse.json(
    { ok: true, pooled, region, mainStyle, prStyle, walk, fence, orWalk },
    { headers: { "Cache-Control": "no-store" } },
  );
}
