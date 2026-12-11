import { promptsInCategories, type SeoCounts } from "./seo-counts";

export type Qa = { q: string; a: string };

/** Visible FAQ on /prompts. Only the second answer may use the attempt wording. */
export function promptsFaqs(c: SeoCounts, liveCategories: number | null = null): Qa[] {
  const span = promptsInCategories(c, liveCategories, { exact: c.ok });
  const howMany = c.ok
    ? `As of ${c.asOf}, ${span}. The entire library is free to read and copy. The numbers are counted live and grow as new categories are added.`
    : `The library holds ${span}. The entire library is free to read and copy.`;
  return [
    { q: "How many AI prompts are in the library?", a: howMany },
    {
      q: "Is this the world's largest AI prompt collection?",
      a: "We are attempting a record for the largest collection of AI prompts on one website, but it is not yet certified, so we do not claim it. See how we count on the world record page (/world-record) and the methodology page (/world-record/methodology).",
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

/** Visible H2 sections on /world-record. Attempt wording stays on this page only. */
export function worldRecordSections(c: SeoCounts, _liveCategories: number | null = null): Qa[] {
  const howMany = c.ok
    ? `On aikitstart.com, as of ${c.asOf}: ${c.exact.total} prompts in ${c.exact.cats} categories. The entire library is free to read and copy. The number we would submit to a record body is the number left after removing duplicates. See the methodology page.`
    : `On aikitstart.com: ${c.total} prompts in ${c.cats} categories. The entire library is free to read and copy. See the methodology page.`;
  return [
    { q: "How many AI prompts are on one website?", a: howMany },
    {
      q: "Is this the world's largest AI prompt collection?",
      a: "No record body has certified it, so we do not claim it. We are attempting the record and it is not yet certified. We plan to propose it to India Book of Records and Guinness World Records. Neither has accepted or certified anything.",
    },
  ];
}

export const PROMPT_DEFINITION =
  "One prompt is one complete instruction for an AI tool: a title and a text, usually 25 to 60 words, with [bracketed] parts to replace with your own details. Each category is planned to hold 1,025 prompts, and every one of them is free to read and copy on this website.";
