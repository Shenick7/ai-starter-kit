import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/util";

const SHARED_ALLOW = ["/", "/api/mcp", "/api/open/"];
// /prompts/<category>/p/<n>: every later page of a category is noindex
// (only page 1 can be indexed), and ~10,000 categories with up to ~20 pages
// each make about 200,000 such URLs. Crawlers walking them gained nothing in
// search and rebuilt each ~200KB page on a cache miss, which showed up as
// ISR writes, the largest hosting cost. Page 1 of every category and the
// group pages stay open to crawlers.
const SHARED_DISALLOW = ["/api/", "/go/", "/admin", "/*?cursor=", "/*?q=", "/*?group=", "/prompts/*/p/"];
const AI_AND_SEARCH_BOTS = [
  "Googlebot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "PerplexityBot",
  "Claude-SearchBot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: SHARED_ALLOW,
        disallow: SHARED_DISALLOW,
      },
      ...AI_AND_SEARCH_BOTS.map((userAgent) => ({
        userAgent,
        allow: SHARED_ALLOW,
        disallow: SHARED_DISALLOW,
      })),
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
