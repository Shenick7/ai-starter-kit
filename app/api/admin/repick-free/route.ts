// POST /api/admin/repick-free?category=<slug>&dry_run=true
// Bearer ADMIN_TOKEN. Re-picks which 25 live prompts sit in sort keys 1–25.
// dry_run=true returns the before and after picks and writes nothing.
// SWAP_ENABLED must be on. Cached category counts are not updated.
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { guard } from "@/lib/admin";
import { sql } from "@/lib/db";
import { repickFree } from "@/lib/repick-free";
import { swapEnabled } from "@/lib/swap-flag";
import { isAdmin } from "@/lib/util";

export const dynamic = "force-dynamic";

function wantsDryRun(req: NextRequest): boolean {
  const value = (req.nextUrl.searchParams.get("dry_run") || "").trim().toLowerCase();
  return value === "1" || value === "true" || value === "yes";
}

export async function POST(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!swapEnabled()) return NextResponse.json({ error: "SWAP_ENABLED is off" }, { status: 409 });
  const g = await guard(req);
  if (g) return g;
  const category = (req.nextUrl.searchParams.get("category") || "").trim().toLowerCase();
  if (!category) return NextResponse.json({ error: "category is required" }, { status: 400 });
  const dryRun = wantsDryRun(req);
  try {
    const result = await repickFree(sql(), category, dryRun);
    if (result.written) {
      try {
        revalidateTag("prompt-preview", { expire: 0 });
        revalidateTag("prompt-category", { expire: 0 });
        revalidatePath(`/prompts/${result.category}`);
      } catch (err) {
        console.warn("repick revalidate skipped", result.category, err);
      }
    }
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    const coded = err as { code?: string; message?: string };
    const status = coded.code === "unknown-category" ? 404 : coded.code === "category-not-public" || coded.code === "free-slots-mismatch" ? 409 : 500;
    console.error("repick-free failed", coded.code || coded.message);
    return NextResponse.json({ ok: false, error: coded.message || "repick failed" }, { status });
  }
}
