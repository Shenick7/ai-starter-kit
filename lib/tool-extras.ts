// Extra, source-backed answers for the two tool pages that already get search
// impressions: /tools/gemini and /tools/google-ai-studio.
//
// Every claim below was read from Google's own pages on CHECKED_ON and is
// cited next to it. Google does not publish numeric free-plan limits on these
// pages ("Limited" for the Gemini app, "see AI Studio" for the API), so none
// are given here. Re-check the sources before changing a claim.
//
// Sources:
//   GEMINI_PLANS   https://gemini.google/subscriptions/
//   API_PRICING    https://ai.google.dev/gemini-api/docs/pricing
//   API_LIMITS     https://ai.google.dev/gemini-api/docs/rate-limits
import type { Faq } from "./faq";

export const CHECKED_ON = "9 December 2026";

export const GEMINI_PLANS = "https://gemini.google/subscriptions/";
export const API_PRICING = "https://ai.google.dev/gemini-api/docs/pricing";
export const API_LIMITS = "https://ai.google.dev/gemini-api/docs/rate-limits";

export type Source = { label: string; url: string };
export type ToolExtra = {
  slug: string;
  heading: string;
  answer: string;
  points: string[];
  howToStart: string[];
  sources: Source[];
  faqs: Faq[];
  /** Internal links to other pages that help the same reader. */
  links: { href: string; label: string }[];
};

const EXTRAS: Record<string, ToolExtra> = {
  gemini: {
    slug: "gemini",
    heading: "Is Gemini free?",
    answer: "Yes. The Gemini app is $0 per month with a Google Account. Google calls the free plan's usage limits “Limited” and does not publish a number.",
    points: [
      "Free plan: access to Gemini and 15 GB of cloud storage, at $0 per month (Google's plans page).",
      "What “Limited” covers: Google lists usage limits, access to its advanced models, image generation and editing, file upload size, Tasks and music creation as “Limited” on Free, and as “More” or higher on paid plans.",
      "Paid plans listed by Google: Google AI Plus $4.99 per month, Google AI Pro $19.99 per month, Google AI Ultra from $99.99 per month. Prices are as shown on Google's page; your country's price may differ.",
    ],
    howToStart: [
      "Open gemini.google.com and sign in with your Google Account.",
      "Type one real task, for example “Explain this electricity bill in simple words”.",
      "Reply with a change (“shorter”, “in Hindi”) instead of starting over.",
    ],
    sources: [
      { label: "Google: Gemini plans and pricing", url: GEMINI_PLANS },
    ],
    faqs: [
      { q: "Is Gemini free?", a: `Yes. Google lists the Gemini app at $0 per month with a Google Account. Usage limits on the free plan are listed as “Limited”, and paid plans (Google AI Plus, Pro and Ultra) raise them. Source: ${GEMINI_PLANS}, checked ${CHECKED_ON}.` },
      { q: "What are the Gemini free plan limits?", a: `Google does not publish a number for the Gemini app. Its plans page lists usage limits, advanced-model access, image generation, file upload size and Tasks as “Limited” on Free and as “More”, “Expanded”, “Higher” or “Highest” on paid plans. Source: ${GEMINI_PLANS}, checked ${CHECKED_ON}.` },
      { q: "How much does Gemini cost if I pay?", a: `Google lists Google AI Plus at $4.99 per month, Google AI Pro at $19.99 per month and Google AI Ultra from $99.99 per month. Your country's price may differ. Source: ${GEMINI_PLANS}, checked ${CHECKED_ON}.` },
      { q: "What is the difference between Gemini and Google AI Studio?", a: "Gemini is the chat app for everyday use. Google AI Studio is a separate playground for trying Gemini models and building your own apps with the Gemini API." },
    ],
    links: [
      { href: "/tools/google-ai-studio", label: "Google AI Studio: is it free?" },
      { href: "/learn/chatgpt-vs-gemini-which-is-best-for-beginners-in-india", label: "ChatGPT vs Gemini for beginners in India" },
      { href: "/learn/best-free-ai-tools-for-students-in-india", label: "Best free AI tools for students in India" },
      { href: "/collections/chatgpt-claude-gemini-prompts", label: "Prompts for ChatGPT, Claude and Gemini" },
    ],
  },
  "google-ai-studio": {
    slug: "google-ai-studio",
    heading: "Is Google AI Studio free?",
    answer: "Yes. Google says AI Studio usage is free of charge in all available regions. The free Gemini API tier has limited model access, and the free-tier limits are shown inside AI Studio, not as fixed numbers in Google's docs.",
    points: [
      "Cost: “Google AI Studio usage is free of charge in all available regions” (Gemini API pricing page).",
      "Free API tier: limited access to certain models, free input and output tokens, and Google AI Studio access. Some top-end models are listed as not available on the Free tier.",
      "Limits: rate limits (requests per minute, tokens per minute, requests per day) depend on the model and your tier. Google says to view your active limits in AI Studio and that they are not guaranteed.",
      "Your data: on the free tier Google says your content is used to improve its products; on the paid tier it says it is not. Avoid putting private or client data into free-tier prompts.",
      "Who can use it: Google lists AI Studio as available in more than 140 countries and for ages 18 and over.",
      "Higher limits: set up billing in AI Studio. Google says Tier 1 needs billing set up (and, on Prepay, at least $5 added).",
    ],
    howToStart: [
      "Go to aistudio.google.com and sign in with a Google Account (18 or older).",
      "Choose a model and type a prompt. Paste in a prompt from our library to test it.",
      "Click “Get code” when you are ready to build your own app.",
    ],
    sources: [
      { label: "Google: Gemini API pricing", url: API_PRICING },
      { label: "Google: Gemini API rate limits", url: API_LIMITS },
      { label: "Google: Gemini plans (AI Studio availability)", url: GEMINI_PLANS },
    ],
    faqs: [
      { q: "Is Google AI Studio free?", a: `Yes. Google's Gemini API pricing page says Google AI Studio usage is free of charge in all available regions. Source: ${API_PRICING}, checked ${CHECKED_ON}.` },
      { q: "What are the Google AI Studio free limits?", a: `The free Gemini API tier gives limited access to certain models. Google does not list fixed free-tier numbers in its docs: rate limits depend on the model and tier, and you view yours in AI Studio. Google also says limits are not guaranteed. Sources: ${API_PRICING} and ${API_LIMITS}, checked ${CHECKED_ON}.` },
      { q: "Does Google use my AI Studio prompts?", a: `On the free tier, Google's pricing page says content is used to improve its products. On the paid tier it says content is not used. Source: ${API_PRICING}, checked ${CHECKED_ON}.` },
      { q: "Do I need a credit card for Google AI Studio?", a: `Not for the Free tier, which Google lists as needing an active project (some projects need verification). Google says you must set up billing in AI Studio to move to a paid tier with higher limits. Source: ${API_LIMITS}, checked ${CHECKED_ON}.` },
      { q: "Is Google AI Studio the same as Gemini?", a: "No. Gemini is Google's chat app. AI Studio is a developer playground for testing Gemini models and prompts, and for getting code to build with the Gemini API." },
    ],
    links: [
      { href: "/tools/gemini", label: "Google Gemini: is it free?" },
      { href: "/learn/how-to-write-a-good-prompt", label: "How to write a good prompt" },
      { href: "/learn/is-the-free-plan-enough", label: "Is the free plan enough?" },
      { href: "/prompts", label: "Free AI prompt library" },
    ],
  },
};

export function toolExtra(slug: string): ToolExtra | null {
  return EXTRAS[slug] ?? null;
}

/** Our FAQs first, then the existing ones whose question we did not already answer. */
export function mergeFaqs(extra: Faq[], existing: Faq[]): Faq[] {
  const seen = new Set(extra.map((f) => f.q.trim().toLowerCase()));
  return [...extra, ...existing.filter((f) => !seen.has(f.q.trim().toLowerCase()))];
}
