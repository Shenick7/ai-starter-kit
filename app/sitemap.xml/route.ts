import { sitemapFiles, sitemapIndexXml } from "@/lib/sitemap-data";

export const revalidate = 86400;

export async function GET() {
  const files = await sitemapFiles();
  return new Response(sitemapIndexXml(files), {
    headers: {
      "Content-Type": "application/xml",
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
