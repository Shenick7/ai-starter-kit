// GET /api/admin/replacements?category=<slug>
// Bearer ADMIN_TOKEN. Staging progress for a replacement run, and the last
// swapped or failed result. With SWAP_ENABLED off this does not query the
// staging tables (they may not exist yet).
import { NextRequest, NextResponse } from "next/server";
import { guard } from "@/lib/admin";
import { sql } from "@/lib/db";
import { replacementStatus } from "@/lib/replace-batch";
import { swapEnabled } from "@/lib/swap-flag";
import { isAdmin } from "@/lib/util";

export const dynamic = "force-dynamic";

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
