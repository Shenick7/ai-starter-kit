import "server-only";
import { unstable_cache } from "next/cache";
import { getPromptStats } from "@/lib/prompt-store";

// One cached read for every title, meta description and JSON-LD count.
// getPromptStats already falls back when the database is down; the cache
// just stops each page from asking again. updatedAt may not survive the
// cache serialiser — use seoCounts().asOf for the visible date.
// v2 adds liveCategoryCount from the prompt_categories cache so a stale
// v1 entry cannot omit the span.
export const getSeoStats = unstable_cache(() => getPromptStats(), ["seo-stats-v2"], { revalidate: 86400, tags: ["prompt-stats"] });
