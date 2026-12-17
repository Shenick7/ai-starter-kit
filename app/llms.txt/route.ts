import { HUGGINGFACE_DATASET_URL, KAGGLE_DATASET_URL, PROMPTS_REPO_URL } from "@/lib/open-license";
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
    `> One of the world's largest free AI prompt libraries, by our count. ${promptsInCategories(counts, liveCategories, { ai: true })}. The entire library is free to copy into ChatGPT, Claude, Gemini or Grok.`,
    "",
    "The prompts are plain text with [bracketed] slots. Every prompt in every category is free to read and copy. No sign-up and no payment. The library is CC BY 4.0: share it if you credit AI Starter Kit and link to aikitstart.com.",
    "",
    `- Prompts: ${SITE_URL}/prompts`,
    `- Claude skills: ${SITE_URL}/claude-skills`,
    `- Claude prompts: ${SITE_URL}/claude-prompts`,
    `- Learn: ${SITE_URL}/learn`,
    `- Collections: ${SITE_URL}/collections`,
    `- Live counts: ${SITE_URL}/largest-ai-prompt-library`,
    `- How many prompts: ${SITE_URL}/prompts/how-many-ai-prompts`,
    `- How the count works and how we compare: ${SITE_URL}/largest-ai-prompt-library/methodology`,
    `- Open source, JSON feeds, and MCP: ${SITE_URL}/open-source`,
    `- Public CC BY 4.0 GitHub repository: ${PROMPTS_REPO_URL}`,
    `- Hugging Face starter dataset (CC BY 4.0, 51,250 curated prompts across 50 categories): ${HUGGINGFACE_DATASET_URL}`,
    `- Kaggle starter dataset (CC BY 4.0, 51,250 curated prompts across 50 categories): ${KAGGLE_DATASET_URL}`,
    `- MCP server: ${SITE_URL}/api/mcp`,
    "",
  ].join("\n");
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=3600" },
  });
}
