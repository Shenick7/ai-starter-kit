import { sitemapEntries, sitemapFileCount, urlsetXml } from "@/lib/sitemap-data";

export const revalidate = 3600;

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const raw = (await params).id.replace(/\.xml$/, "");
  const id = Number(raw);
  const count = await sitemapFileCount();
  if (!Number.isInteger(id) || id < 0 || id >= count) return new Response("Not found", { status: 404 });
  const entries = await sitemapEntries(id);
  return new Response(urlsetXml(entries), {
    headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400" },
  });
}
