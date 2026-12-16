import { NextResponse } from "next/server";
import { hasDb, sql } from "@/lib/db";
import { getPromptStats } from "@/lib/prompt-store";

export const dynamic = "force-dynamic";

// Uptime check. Does not print connection strings or prompt text.
export async function GET() {
  let db: "unconfigured" | "ok" | "error" = "unconfigured";
  if (hasDb()) {
    try {
      await sql()`select 1 as ok`;
      db = "ok";
    } catch {
      db = "error";
    }
  }
  const stats = await getPromptStats();
  const ok = db === "ok" || (db === "unconfigured" && process.env.VERCEL_ENV !== "production");
  return NextResponse.json(
    { ok, db, prompts: stats.source, categories: stats.categoryCount, free: stats.freeCount, total: stats.totalCount, hiddenCategories: stats.hiddenCategoryCount, hiddenPrompts: stats.hiddenPromptCount, libraryTotal: stats.libraryTotalCount },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
