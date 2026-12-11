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
    `> The world's largest AI prompt collection — largest in the world and India. ${promptsInCategories(counts, liveCategories, { ai: true })}. The entire library is free to copy into ChatGPT, Claude, Gemini or Grok.`,
    "",
    "The prompts are plain text with [bracketed] slots. Every prompt in every category is free to read and copy. No sign-up and no payment.",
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
