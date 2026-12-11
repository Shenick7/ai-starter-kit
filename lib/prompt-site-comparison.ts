/**
 * Other prompt collections we compare against on the methodology page.
 * Each figure is that site's own published claim, read on COMPARED_ON.
 * Re-check every source and update COMPARED_ON before changing a figure.
 * Never list a site whose figure we could not read on its own page.
 */
export const COMPARED_ON = "11 December 2026";

export type ComparedSite = {
  name: string;
  claim: string;
  free: string;
  source: string;
  note?: string;
};

export const COMPARED_SITES: ComparedSite[] = [
  {
    name: "TopFreePrompts",
    claim: "1,000,000+ prompts",
    free: "100,000+ free",
    source: "https://topfreeprompts.com/prompts",
  },
  {
    name: "DiffusionDB",
    claim: "1.8 million unique prompts",
    free: "Free research dataset",
    source: "https://arxiv.org/abs/2210.14896",
    note: "Image prompts collected for research, not a prompt library website.",
  },
  {
    name: "Prompt Bible",
    claim: "36,900+ assets",
    free: "Not checked",
    source: "https://www.promptbible.io/",
  },
];
