import { sitemapFiles, sitemapIndexXml } from "@/lib/sitemap-data";

export const revalidate = 86400;

export async function GET() {
  const files = await sitemapFiles();
  return new Response(sitemapIndexXml(files), {
    headers: {
      "Content-Type": "application/xml",
      "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
      "CDN-Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
      "Vercel-CDN-Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
