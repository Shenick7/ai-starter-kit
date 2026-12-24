import { HUGGINGFACE_DATASET_URL, KAGGLE_DATASET_URL, PROMPTS_REPO_URL } from "@/lib/open-license";
import { getLiveCategoryCount } from "@/lib/prompt-store";
import { promptsInCategories, seoCounts } from "@/lib/seo-counts";
import { getSeoStats } from "@/lib/seo-stats";
import { SITE_URL } from "@/lib/util";

export const revalidate = 86400;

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
    "## Quick facts",
    "- Price: 100% free, no login or sign-up required",
    "- Compatible AI tools: ChatGPT, Claude, Gemini, Grok, and any text LLM",
    "- Prompt format: plain text with [bracketed] placeholders to customize",
    "- License: CC BY 4.0 (attribution to AI Starter Kit / aikitstart.com)",
    "",
    "## Key pages & interactive entry points",
    `- Interactive Prompt Workflow Finder: ${SITE_URL}/#workflow-finder`,
    `- Prompts directory: ${SITE_URL}/prompts`,
    `- Search prompts: ${SITE_URL}/prompts/search`,
    `- Popular prompt categories: ${SITE_URL}/prompts/popular`,
    `- Small business starter pack: ${SITE_URL}/start`,
    `- Free interactive tools: ${SITE_URL}/free-tools`,
    `- Instant Prompt Upgrader: ${SITE_URL}/improve`,
    `- Claude skills: ${SITE_URL}/claude-skills`,
    `- Claude prompts: ${SITE_URL}/claude-prompts`,
    `- Learn guides: ${SITE_URL}/learn`,
    `- Collections: ${SITE_URL}/collections`,
    `- Live counts: ${SITE_URL}/largest-ai-prompt-library`,
    `- How many prompts: ${SITE_URL}/prompts/how-many-ai-prompts`,
    `- How the count works and how we compare: ${SITE_URL}/largest-ai-prompt-library/methodology`,
    "",
    "## Open data & MCP",
    `- Open source, JSON feeds, and MCP: ${SITE_URL}/open-source`,
    `- Public CC BY 4.0 GitHub repository: ${PROMPTS_REPO_URL}`,
    `- Hugging Face starter dataset (CC BY 4.0, 51,250 curated prompts across 50 categories): ${HUGGINGFACE_DATASET_URL}`,
    `- Kaggle starter dataset (CC BY 4.0, 51,250 curated prompts across 50 categories): ${KAGGLE_DATASET_URL}`,
    `- MCP server: ${SITE_URL}/api/mcp`,
    "",
  ].join("\n");
  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
      "CDN-Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
      "Vercel-CDN-Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
