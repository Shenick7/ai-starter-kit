import { COMPARED_ON } from "./prompt-site-comparison";
import { COUNT_METHOD_PATH, LARGEST_PATH, promptsInCategories, type SeoCounts } from "./seo-counts";

export type Qa = { q: string; a: string };

/** Direct answer used on /prompts and /largest-ai-prompt-library. */
export function largestClaimAnswer(c: SeoCounts, liveCategories: number | null = null): string {
  const span = c.ok
    ? `As of ${c.asOf}, ${promptsInCategories(c, liveCategories, { exact: true, ai: true })}.`
    : `${promptsInCategories(c, liveCategories, { ai: true })}.`;
  return `It is one of the world's largest free AI prompt libraries. ${span} That is more than any other prompt collection in our comparison, where each other figure is that site's own published claim as of ${COMPARED_ON}. No outside body has checked our count yet. Complete categories and prompts are read live from our database after duplicates are removed.`;
}

/** Visible FAQ on /prompts. The second answer states the qualified collection claim. */
export function promptsFaqs(c: SeoCounts, liveCategories: number | null = null): Qa[] {
  const span = promptsInCategories(c, liveCategories, { exact: c.ok });
  const howMany = c.ok
    ? `As of ${c.asOf}, ${span}. The entire library is free to read and copy. The numbers are counted live and grow as new categories are added.`
    : `The library holds ${span}. The entire library is free to read and copy.`;
  return [
    { q: "How many AI prompts are in the library?", a: howMany },
    {
      q: "Is this the world's largest AI prompt collection?",
      a: `${largestClaimAnswer(c, liveCategories)} See the live counts (${LARGEST_PATH}) and how we count and compare (${COUNT_METHOD_PATH}).`,
    },
    {
      q: "Are the prompts really free?",
      a: "Yes. The entire library is free to read and copy, in every category. No sign-up and no payment.",
    },
    {
      q: "Which AI tools do the prompts work with?",
      a: "They are plain text with [bracketed] slots, so you can paste them into ChatGPT, Claude, Gemini, Grok or any other AI chat tool. Each prompt also has a button to open it in ChatGPT, Claude, Gemini or Grok. Prompts are generated with AI and checked automatically for duplicates; see the methodology page.",
    },
  ];
}

export const PROMPT_DEFINITION =
  "One prompt is one complete instruction for an AI tool: a title and a text, usually 25 to 60 words, with [bracketed] parts to replace with your own details. Each category is planned to hold 1,025 prompts, and every one of them is free to read and copy on this website.";
