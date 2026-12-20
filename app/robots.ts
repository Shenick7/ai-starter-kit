import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/util";

const SHARED_ALLOW = ["/", "/api/mcp", "/api/open/"];
const SHARED_DISALLOW = ["/api/", "/go/", "/admin", "/*?cursor=", "/*?q=", "/*?group="];
const AI_AND_SEARCH_BOTS = [
  "Googlebot",
  "Google-Extended",
  "OAI-SearchBot",
  "ChatGPT-User",
  "PerplexityBot",
  "ClaudeBot",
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
