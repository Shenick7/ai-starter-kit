import { getLiveCategoryCount } from "@/lib/prompt-store";
import { promptsInCategories, seoCounts } from "@/lib/seo-counts";
import { getSeoStats } from "@/lib/seo-stats";
import { SITE_URL } from "@/lib/util";

export const revalidate = 3600;

export async function GET() {
  const [stats, liveCategories] = await Promise.all([getSeoStats(), getLiveCategoryCount()]);
  const counts = seoCounts(stats);
  const body = [
    "# AI Starter Kit",
    "",
    `> The world's largest AI prompt collection — largest in the world and India. ${promptsInCategories(counts, liveCategories, { ai: true })}. ${counts.free} are free to copy into ChatGPT, Claude or Gemini.`,
    "",
    "The prompts are plain text with [bracketed] slots. 25 prompts in each category are free. A 1,000-prompt pack for a category costs ₹999.",
    "",
    `- Prompts: ${SITE_URL}/prompts`,
    `- Collections: ${SITE_URL}/collections`,
    `- World's largest collection: ${SITE_URL}/largest-ai-prompt-library`,
    `- How many prompts: ${SITE_URL}/prompts/how-many-ai-prompts`,
    `- How the count works: ${SITE_URL}/largest-ai-prompt-library/methodology`,
    "",
  ].join("\n");
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=3600" },
  });
}
