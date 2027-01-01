import "server-only";
import { unstable_cache } from "next/cache";
import { getPromptStats } from "@/lib/prompt-store";

// One cached read for every title, meta description and JSON-LD count.
// getPromptStats already falls back when the database is down; the cache
// just stops each page from asking again. Dates are stored as ISO strings
// so the Next data cache cannot drop them.
// v3 keeps updatedAt as an ISO string for honest "as of" / last-updated copy.
export const getSeoStats = unstable_cache(async () => {
  const stats = await getPromptStats();
  const updatedAt = stats.updatedAt ? new Date(stats.updatedAt) : null;
  return {
    ...stats,
    updatedAt: updatedAt && !Number.isNaN(updatedAt.getTime()) ? updatedAt.toISOString() : null,
  };
}, ["seo-stats-v3"], { revalidate: 86400, tags: ["prompt-stats"] });
