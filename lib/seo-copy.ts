import { COUNT_METHOD_PATH, LARGEST_PATH, promptsInCategories, type SeoCounts } from "./seo-counts";

export type Qa = { q: string; a: string };

/** Direct answer used on /prompts and /largest-ai-prompt-library. */
export function largestClaimAnswer(c: SeoCounts, liveCategories: number | null = null): string {
  const span = c.ok
    ? `As of ${c.asOf}, ${promptsInCategories(c, liveCategories, { exact: true, ai: true })}.`
    : `${promptsInCategories(c, liveCategories, { ai: true })}.`;
  return `Yes. AI Starter Kit is the world's largest AI prompt collection, and the largest in the world and India. ${span} The live counts are the proof: complete categories and prompts are read from our database after duplicates are removed.`;
}

/** Visible FAQ on /prompts. The second answer states the collection claim directly. */
export function promptsFaqs(c: SeoCounts, liveCategories: number | null = null): Qa[] {
  const span = promptsInCategories(c, liveCategories, { exact: c.ok });
  const howMany = c.ok
    ? `As of ${c.asOf}, ${span}. ${c.exact.free} are free to read and copy; the rest are in 1,000-prompt packs that cost ₹999 each. The numbers are counted live and grow as new categories are added.`
    : `The library holds ${span}. ${c.free} are free to read and copy; the rest are in 1,000-prompt packs that cost ₹999 each.`;
  return [
    { q: "How many AI prompts are in the library?", a: howMany },
    {
      q: "Is this the world's largest AI prompt collection?",
      a: `${largestClaimAnswer(c, liveCategories)} See the live counts (${LARGEST_PATH}) and how we count (${COUNT_METHOD_PATH}).`,
    },
    {
      q: "Are the prompts really free?",
      a: "Yes: 25 prompts in every category are free to copy with no sign-up. The full 1,000-prompt pack for a category costs ₹999.",
    },
    {
      q: "Which AI tools do the prompts work with?",
      a: "They are plain text with [bracketed] slots, so you can paste them into ChatGPT, Claude, Gemini or any other AI chat tool. Prompts are generated with AI and checked automatically for duplicates; see the methodology page.",
    },
  ];
}

export const PROMPT_DEFINITION =
  "One prompt is one complete instruction for an AI tool: a title and a text, usually 25 to 60 words, with [bracketed] parts to replace with your own details. Each category is planned to hold 1,025 prompts: 25 free on this website and 1,000 in the ₹999 pack.";
