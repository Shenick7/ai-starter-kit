// Hand-checked corrections for tool listings that live only in the database.
// Approved submissions are not in lib/tools.ts, and seeding never changes
// existing rows ("on conflict (slug) do nothing"). Applied when entries are
// read, so the stored row is left untouched and reverting this file restores
// the previous text.
//
// edform: Edform changed its prices on 16 December 2026 (request from the
// Edform team). Verified on https://edform.com/pricing on 17 December 2026:
//   Basic (free): free forever, no time limit; 5 AI points, given once.
//   Pro: $4/teacher/month (6 months $18, yearly $30), 300 AI points a month.
//   School: $3 per teacher per month, from 5 teachers.

export type ListingCorrection = {
  freePlan?: string;
  /** Shown as "checked <date>" / "Last checked: <date>" for this tool only. */
  lastChecked?: string;
};

export const LISTING_CORRECTIONS: Readonly<Record<string, ListingCorrection>> = {
  edform: {
    freePlan:
      "Every feature is free on the Basic plan with no time limit, and new free accounts get 5 AI points, given once. Pro is $4/teacher/month (or $18 for 6 months, or $30/year) with 300 AI points a month. School seats are $3/teacher/month, from 5 teachers.",
    lastChecked: "Dec 2026",
  },
};

export function applyListingCorrection<T extends { slug: string; freePlan: string }>(entry: T): T {
  const c = LISTING_CORRECTIONS[entry.slug];
  if (!c?.freePlan) return entry;
  return { ...entry, freePlan: c.freePlan };
}

export function listingLastChecked(slug: string, fallback: string): string {
  return LISTING_CORRECTIONS[slug]?.lastChecked ?? fallback;
}
