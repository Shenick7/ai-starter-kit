// GET /api/admin/replacements?category=<slug>
// Bearer ADMIN_TOKEN. Staging progress for a replacement run, and the last
// swapped or failed result. With SWAP_ENABLED off this does not query the
// staging tables (they may not exist yet).
//
// POST /api/admin/replacements?replace_run_id=<uuid>
// Bearer ADMIN_TOKEN. Finish the swap for a staged run. Safe to call again
// for the same replace_run_id: a completed swap returns swapped and writes
// nothing, and a timed-out swap rolls back so the next call finishes it
// without inserting the staged prompts a second time.
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { guard } from "@/lib/admin";
import { isStatementTimeout } from "@/lib/db-errors";
import { sql } from "@/lib/db";
import { finishReplacementRun, replacementStatus } from "@/lib/replace-batch";
import { UUID_RE } from "@/lib/ingest-core";
import { swapEnabled } from "@/lib/swap-flag";
import { isAdmin } from "@/lib/util";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Vercel Pro ceiling. The swap transaction sets statement_timeout to 120s,
// under this limit, so a slow statement returns an error the caller can
// retry instead of the platform killing the function.
export const maxDuration = 300;

function revalidateSwappedCategory(slug: string): void {
  try {
    revalidateTag("prompt-sitemap", { expire: 0 });
    revalidateTag("prompt-preview", { expire: 0 });
    revalidateTag("prompt-category", { expire: 0 });
    revalidateTag("prompt-stats", { expire: 0 });
    revalidatePath(`/prompts/${slug}`);
    revalidatePath("/sitemap.xml");
  } catch (err) {
    console.warn("replacement revalidate skipped", slug, err);
  }
}

async function readRunId(req: NextRequest): Promise<string> {
  const fromQuery = (req.nextUrl.searchParams.get("replace_run_id") || "").trim();
  if (fromQuery) return fromQuery;
  const text = await req.text();
  if (!text.trim()) return "";
  try {
    const body = JSON.parse(text) as { replace_run_id?: unknown };
    return typeof body.replace_run_id === "string" ? body.replace_run_id.trim() : "";
  } catch {
    return "";
  }
}

export async function GET(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const category = (req.nextUrl.searchParams.get("category") || "").trim().toLowerCase();
  if (!category) return NextResponse.json({ error: "category is required" }, { status: 400 });
  if (!swapEnabled()) {
    return NextResponse.json({ ok: true, enabled: false, category, staging: null, last: null });
  }
  const g = await guard(req);
  if (g) return g;
  try {
    const status = await replacementStatus(sql(), category);
    return NextResponse.json({ ok: true, enabled: true, category, ...status });
  } catch (err) {
    const coded = err as { code?: string };
    if (coded.code === "42P01") {
      return NextResponse.json(
        { ok: false, error: "replacement tables are not migrated (run scripts/migrate-replacements.sql)" },
        { status: 503 },
      );
    }
    console.error("replacement status failed", err);
    return NextResponse.json({ ok: false, error: "replacement status failed" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!swapEnabled()) return NextResponse.json({ error: "SWAP_ENABLED is off" }, { status: 409 });
  const g = await guard(req);
  if (g) return g;
  const runId = await readRunId(req);
  if (!UUID_RE.test(runId)) {
    return NextResponse.json({ ok: false, error: "replace_run_id must be a UUID" }, { status: 400 });
  }
  const db = sql();
  try {
    const outcome = await finishReplacementRun(db, runId);
    if (outcome.swap === "pending" && outcome.accepted === 0) {
      return NextResponse.json({ ok: false, error: "replacement run not found", replace_run_id: runId }, { status: 404 });
    }
    let category: string | null = null;
    if (outcome.swap === "swapped") {
      const [row] = await db<{ category: string }[]>`
        select category from prompt_replacement_runs where replace_run_id = ${runId}::uuid
      `;
      category = row?.category ?? null;
      if (category) revalidateSwappedCategory(category);
    }
    const status = outcome.swap === "swapped" ? 200 : 409;
    return NextResponse.json({
      ok: outcome.swap === "swapped",
      replace_run_id: runId,
      category,
      swap: outcome.swap,
      accepted: outcome.accepted,
      free: outcome.free,
      fail_reasons: outcome.fail_reasons,
    }, { status });
  } catch (err) {
    const coded = err as { code?: string; message?: string };
    const timedOut = isStatementTimeout(err) || String(coded.message || "").includes("canceling statement due to statement timeout");
    if (timedOut || coded.code === "swap-would-drop-count" || coded.code === "swap-partial-quality" || coded.code === "swap-partial-collision") {
      console.error("replacement swap retryable", coded.code || "statement-timeout");
      return NextResponse.json(
        { ok: false, error: "swap did not finish; retry this same replace_run_id", replace_run_id: runId },
        { status: 503 },
      );
    }
    if (coded.code === "42P01") {
      return NextResponse.json(
        { ok: false, error: "replacement tables are not migrated (run scripts/migrate-replacements.sql)" },
        { status: 503 },
      );
    }
    console.error("replacement swap failed", coded.code || coded.message);
    return NextResponse.json({ ok: false, error: "replacement swap failed", replace_run_id: runId }, { status: 500 });
  }
}
