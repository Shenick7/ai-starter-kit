// Sponsor slot prices. No server-only imports here: the inquiry form
// (a client component) reads the labels from this file.
// Featured: $19/month (about ₹1,800) from 12 Dec 2026 (was $29 since launch), owner's call while traffic is small.
// Bar: $15/month, set when featured was $29.
// Newsletter: low opening price while the subscriber list is small.
export const FEATURED_PRICE_USD = 19;
export const FEATURED_PRICE_INR = 1800; // approx $19 at ~93.9 INR/USD, rounded
export const FEATURED_PRICE_LABEL = "$19/month (about ₹1,800)";
export const BAR_PRICE_USD = 15;
export const BAR_PRICE_INR = 1400; // approx $15 at ~93.9 INR/USD, rounded
export const BAR_PRICE_LABEL = "$15/month (about ₹1,400)";
export const NEWSLETTER_PRICE_USD = 9;
export const NEWSLETTER_PRICE_INR = 850; // approx $9 at ~93.9 INR/USD, rounded
export const NEWSLETTER_PRICE_LABEL = "$9/month (about ₹850)";
export const SPONSOR_PRICE_LABEL: Record<string, string> = { featured: FEATURED_PRICE_LABEL, bar: BAR_PRICE_LABEL, newsletter: NEWSLETTER_PRICE_LABEL };
export const SPONSOR_DEFAULT_PRICE_INR: Record<string, number> = { featured: FEATURED_PRICE_INR, bar: BAR_PRICE_INR, newsletter: NEWSLETTER_PRICE_INR };

// The newsletter ad is only sold once the list is big enough to be worth paying for.
export const NEWSLETTER_AD_MIN_SUBSCRIBERS = 500;
// The cheapest slot on sale, used in the house ad ("from ...").
export const LOWEST_PRICE_LABEL = BAR_PRICE_LABEL;
