import { sitemapFileCount, sitemapIndexXml } from "@/lib/sitemap-data";

export const revalidate = 3600;

export async function GET() {
  const count = await sitemapFileCount();
  const ids = Array.from({ length: count }, (_, i) => i);
  return new Response(sitemapIndexXml(ids), {
    headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400" },
  });
}
