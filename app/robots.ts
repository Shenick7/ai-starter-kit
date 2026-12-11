import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/util";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{
      userAgent: "*",
      allow: ["/", "/api/mcp", "/api/open/"],
      disallow: ["/api/", "/go/", "/admin", "/*?cursor=", "/*?q=", "/*?group="],
    }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
