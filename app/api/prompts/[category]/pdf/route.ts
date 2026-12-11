import { NextResponse } from "next/server";
import { buildCategoryPdf, pdfResponseHeaders } from "@/lib/category-pdf";
import { loadCategoryPdfSource } from "@/lib/open-load";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(_req: Request, ctx: { params: Promise<{ category: string }> }) {
  const { category } = await ctx.params;
  const loaded = await loadCategoryPdfSource(category);
  if (!loaded.ok) {
    const missing = loaded.status === 404;
    return new NextResponse(missing ? "Category not found\n" : "These prompts are taking too long to load. Please try again.\n", {
      status: loaded.status,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }
  const bytes = await buildCategoryPdf({
    slug: loaded.category.slug,
    name: loaded.category.name,
    promptCount: loaded.category.promptCount,
    prompts: loaded.prompts,
  });
  return new NextResponse(Buffer.from(bytes), {
    headers: pdfResponseHeaders(loaded.category.slug),
  });
}
