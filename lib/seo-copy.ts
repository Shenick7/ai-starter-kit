import { liveCategorySpan, promptsInCategories, type SeoCounts } from "./seo-counts";

export type Qa = { q: string; a: string };

/** Visible FAQ on /prompts. Only the second answer may use the attempt wording. */
export function promptsFaqs(c: SeoCounts, liveCategories: number | null = null): Qa[] {
  const span = promptsInCategories(c, liveCategories, { exact: c.ok });
  const howMany = c.ok
    ? `As of ${c.asOf}, ${span}. ${c.exact.free} are free to read and copy; the rest are in 1,000-prompt packs that cost ₹999 each. The numbers are counted live and grow as new categories are added.`
    : `The library holds ${span}. ${c.free} are free to read and copy; the rest are in 1,000-prompt packs that cost ₹999 each.`;
  return [
    { q: "How many AI prompts are in the library?", a: howMany },
    {
      q: "Is this the world's largest AI prompt collection?",
      a: "We are attempting a record for the largest collection of AI prompts on one website, but it is not yet certified, so we do not claim it. See how we count on the world record page (/world-record) and the methodology page (/world-record/methodology).",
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
export function worldRecordSections(c: SeoCounts, liveCategories: number | null = null): Qa[] {
  const live = liveCategorySpan(c, liveCategories);
  const howMany = c.ok
    ? live != null
      ? `On aikitstart.com, as of ${c.asOf}: ${promptsInCategories(c, live, { exact: true, also: `${c.exact.free} free` })}. Most of that count is prompts that are only in the paid ₹999 packs, not free to read; the number we would submit to a record body is the number left after removing duplicates. See the methodology page.`
      : `On aikitstart.com, as of ${c.asOf}: ${c.exact.total} prompts in ${c.exact.cats} categories (${c.exact.free} free). Most of that count is prompts that are only in the paid ₹999 packs, not free to read; the number we would submit to a record body is the number left after removing duplicates. See the methodology page.`
    : `On aikitstart.com: ${c.total} prompts in ${c.cats} categories (${c.free} free). Most of that count is prompts that are only in the paid ₹999 packs, not free to read. See the methodology page.`;
  return [
    { q: "How many AI prompts are on one website?", a: howMany },
    {
      q: "Is this the world's largest AI prompt collection?",
      a: "No record body has certified it, so we do not claim it. We are attempting the record and it is not yet certified. We plan to propose it to India Book of Records and Guinness World Records. Neither has accepted or certified anything.",
    },
  ];
}

export const PROMPT_DEFINITION =
  "One prompt is one complete instruction for an AI tool: a title and a text, usually 25 to 60 words, with [bracketed] parts to replace with your own details. Each category is planned to hold 1,025 prompts: 25 free on this website and 1,000 in the ₹999 pack.";
