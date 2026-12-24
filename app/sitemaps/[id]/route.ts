import { sitemapEntries, sitemapFileCount, urlsetXml } from "@/lib/sitemap-data";

export const revalidate = 86400;
export const dynamicParams = true;

// Two files until the library passes 45,000 categories. dynamicParams covers
// a later split without a full prompts-table read at build time.
export function generateStaticParams() {
  return [{ id: "0" }, { id: "1" }];
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const raw = (await params).id.replace(/\.xml$/, "");
  const id = Number(raw);
  const count = await sitemapFileCount();
  if (!Number.isInteger(id) || id < 0 || id >= count) return new Response("Not found", { status: 404 });
  const entries = await sitemapEntries(id);
  return new Response(urlsetXml(entries), {
    headers: {
      "Content-Type": "application/xml",
      "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
      "CDN-Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
      "Vercel-CDN-Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
