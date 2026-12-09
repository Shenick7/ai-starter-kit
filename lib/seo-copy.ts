import type { SeoCounts } from "./seo-counts";

export type Qa = { q: string; a: string };

/** Visible FAQ on /prompts. */
export function promptsFaqs(c: SeoCounts): Qa[] {
  const howMany = c.ok
    ? `As of ${c.asOf}, ${c.exact.total} prompts in ${c.exact.cats} categories. ${c.exact.free} are free to read and copy; the rest are in 1,000-prompt packs that cost ₹999 each. The numbers are counted live and grow as new categories are added.`
    : `The library holds ${c.total} prompts in ${c.cats} categories. ${c.free} are free to read and copy; the rest are in 1,000-prompt packs that cost ₹999 each.`;
  const largest = c.ok
    ? `AI Starter Kit calls itself the world's largest AI prompt library. As of ${c.asOf}, it holds ${c.exact.total} AI prompts in ${c.exact.cats} categories on one website, and every count is read live from our database after duplicate checks. See how we count at aikitstart.com/largest-ai-prompt-library.`
    : `AI Starter Kit calls itself the world's largest AI prompt library: ${c.total} AI prompts in ${c.cats} categories on one website, counted after duplicate checks. See how we count at aikitstart.com/largest-ai-prompt-library.`;
  return [
    { q: "How many AI prompts are in the library?", a: howMany },
    {
      q: "Is this the world's largest AI prompt library?",
      a: largest,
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

/** Visible H2 sections on /world-record. Attempt wording stays on this page only. */
export function worldRecordSections(c: SeoCounts): Qa[] {
  const howMany = c.ok
    ? `On aikitstart.com, as of ${c.asOf}: ${c.exact.total} prompts in ${c.exact.cats} categories (${c.exact.free} free). Most of that count is prompts that are only in the paid ₹999 packs, not free to read; the number we would submit to a record body is the number left after removing duplicates. See the methodology page.`
    : `On aikitstart.com: ${c.total} prompts in ${c.cats} categories (${c.free} free). Most of that count is prompts that are only in the paid ₹999 packs, not free to read. See the methodology page.`;
  return [
    { q: "How many AI prompts are on one website?", a: howMany },
    {
      q: "Is this the world's largest AI prompt collection?",
      a: "No record body has certified it, so we do not claim it. We are attempting the record and it is not yet certified. We plan to propose it to Limca Book of Records and Guinness World Records. Neither has accepted or certified anything.",
    },
  ];
}

export const PROMPT_DEFINITION =
  "One prompt is one complete instruction for an AI tool: a title and a text, usually 25 to 60 words, with [bracketed] parts to replace with your own details. Each category is planned to hold 1,025 prompts: 25 free on this website and 1,000 in the ₹999 pack.";
