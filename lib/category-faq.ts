import type { Faq } from "./faq";
import { formatExact } from "./seo-counts";

export type CategoryFaqPrompt = {
  title: string;
  text: string;
};

export type CategoryFaqInput = {
  name: string;
  groupName?: string | null;
  promptCount: number;
  prompts: readonly CategoryFaqPrompt[];
};

const SLOT_RE = /\[([^\[\]\n]{2,40})\]/g;

function extractTopSlots(prompts: readonly CategoryFaqPrompt[], max = 3): string[] {
  const counts = new Map<string, number>();
  for (const p of prompts) {
    for (const match of p.text.matchAll(SLOT_RE)) {
      const slot = match[1].trim();
      if (!slot) continue;
      counts.set(slot, (counts.get(slot) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, max)
    .map(([slot]) => `[${slot}]`);
}

function joinNatural(items: readonly string[]): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}

/**
 * Deterministic, data-driven long-tail Q&A for category pages that do not
 * already render PriorityCategoryContent. Every answer uses real prompt titles
 * and [bracketed] slots from the category page itself.
 */
export function buildCategoryFaqs(input: CategoryFaqInput): Faq[] {
  if (input.prompts.length === 0) return [];
  const lower = input.name.toLowerCase();
  const countLabel = formatExact(Math.max(input.promptCount, input.prompts.length));
  const sampleTitles = input.prompts
    .slice(0, 4)
    .map((p) => p.title.trim())
    .filter(Boolean)
    .map((t) => `"${t}"`);
  const topSlots = extractTopSlots(input.prompts, 3);
  const slotHint = topSlots.length > 0
    ? ` Replace the [bracketed] placeholders such as ${joinNatural(topSlots)} with your own details before sending.`
    : " Add your specific context, goals, or constraints in a follow-up message to tailor the output.";

  const faqs: Faq[] = [
    {
      q: `How do I use AI prompts for ${lower} in ChatGPT, Claude, or Gemini?`,
      a: `Click Copy on any ${lower} prompt above and paste it into ChatGPT, Claude, Gemini, or Grok.${slotHint}`,
    },
    {
      q: `What ${lower} tasks do these free AI prompts cover?`,
      a: sampleTitles.length > 0
        ? `This ${lower} library covers ${countLabel} ready-to-use prompts${input.groupName ? ` in the ${input.groupName} section` : ""}, including ${joinNatural(sampleTitles)}. Browse this page to copy any prompt in one click.`
        : `This ${lower} library includes ${countLabel} ready-to-use prompts you can copy and customize for everyday tasks.`,
    },
    {
      q: `Are all ${countLabel} ${lower} prompts free to copy and customize?`,
      a: `Yes. Every ${lower} prompt on AI Starter Kit is 100% free to read, copy, and adapt with no sign-up or payment required. The collection is shared under CC BY 4.0.`,
    },
    {
      q: `Which AI model works best for ${lower} prompts?`,
      a: `All prompts are plain text with [bracketed] slots, so they work in ChatGPT, Claude, Gemini, and Grok. For longer drafts or nuanced ${lower} scenarios, ask one follow-up question specifying your audience, tone, and format.`,
    },
  ];

  return faqs;
}
