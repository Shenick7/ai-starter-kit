// Search titles and descriptions for tool pages.
//
// Default: "Is {name} free? What it is and how to start". Two Google pages
// get titles that use the words people actually search. Search Console,
// 16 Nov - 15 Dec 2026:
// - /tools/google-ai-studio: "gemini ai studio" 384 impressions, avg position
//   5.8, 0 clicks; "google studio ai" 74 impressions, position 5.4, 0 clicks.
// - /tools/gemini: "gemini ai free" 177 impressions, position 12.0, 0 clicks.
// Page content is unchanged; only the <title> and meta description differ.

export type ToolSeo = { title: string; description?: string };

export const TOOL_SEO_OVERRIDES: Readonly<Record<string, ToolSeo>> = {
  "google-ai-studio": {
    title: "Google AI Studio (Gemini AI Studio): is it free?",
    description:
      "Google AI Studio, often searched as Gemini AI Studio, is Google's free playground for Gemini models. How to start in 5 minutes and what the free plan includes.",
  },
  gemini: {
    title: "Gemini AI free: is Google Gemini free, and how to start",
  },
};

export function toolSeoTitle(slug: string, name: string): string {
  return TOOL_SEO_OVERRIDES[slug]?.title ?? `Is ${name} free? What it is and how to start`;
}

export function toolSeoDescription(slug: string, name: string, tagline: string): string {
  return (
    TOOL_SEO_OVERRIDES[slug]?.description ??
    `${tagline} How to start in 5 minutes and whether ${name}'s free plan is enough.`
  );
}
