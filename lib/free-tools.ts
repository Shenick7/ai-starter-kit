// The free, no-sign-up tools on the site that are not prompt categories.
// One list feeds the homepage section, the /free-tools page, the main menu
// and the footer, so a new tool only has to be added here.

export type FreeTool = {
  href: string;
  emoji: string;
  name: string;
  /** One plain sentence: what you get. */
  blurb: string;
  /** Short label for the footer row. */
  footer: string;
};

export const FREE_TOOLS: readonly FreeTool[] = [
  {
    href: "/improve",
    emoji: "✨",
    name: "Instant Prompt Upgrader",
    blurb: "Paste a rough prompt and get a scored, structured upgrade for ChatGPT, Claude, Gemini, Grok or Perplexity.",
    footer: "Prompt upgrader",
  },
  {
    href: "/start",
    emoji: "🚀",
    name: "50 prompts for your business",
    blurb: "Hand-written prompts for WhatsApp replies, reviews, posts and offers, each with an example answer.",
    footer: "50 business prompts",
  },
  {
    href: "/festival-posts",
    emoji: "🪔",
    name: "Festival post maker",
    blurb: "A festival offer post for WhatsApp, Instagram or a poster, in Tamil, Hindi or English.",
    footer: "Festival posts",
  },
  {
    href: "/review-reply",
    emoji: "⭐",
    name: "Google review reply maker",
    blurb: "Paste a Google review and get a calm, polite owner reply, in English, Tamil, Hindi and more.",
    footer: "Review replies",
  },
  {
    href: "/reel-hooks",
    emoji: "🎬",
    name: "Reel hooks for shops",
    blurb: "Opening lines for Instagram Reels, YouTube Shorts and WhatsApp status, plus a hook maker.",
    footer: "Reel hooks",
  },
  {
    href: "/shop-tools",
    emoji: "🧮",
    name: "Shop calculators",
    blurb: "GST, profit margin, discount, EMI, break-even and more. Works on your phone.",
    footer: "Shop calculators",
  },
  {
    href: "/claude-skills",
    emoji: "🧰",
    name: "Free Claude skills",
    blurb: "Ready-made skills for WhatsApp orders, review replies, festival posts and quotations.",
    footer: "Claude skills",
  },
  {
    href: "/claude-prompts",
    emoji: "🚀",
    name: "100 Claude prompts for 2027",
    blurb: "Customer replies, posts, Reels, pricing, CVs and trip plans. Fill the blanks and copy.",
    footer: "Claude prompts",
  },
  {
    href: "/math-steps",
    emoji: "✏️",
    name: "Maths step by step",
    blurb: "Type any maths problem and get every step explained, your working checked or practice problems.",
    footer: "Maths steps",
  },
  {
    href: "/prompts/generator",
    emoji: "✍️",
    name: "Prompt generator",
    blurb: "Pick a role, say what you want, and get a ready-to-copy prompt for any AI tool.",
    footer: "Prompt generator",
  },
  {
    href: "/gift",
    emoji: "🎁",
    name: "Free AI kit for your shop",
    blurb: "Three ready-made prompts: festival posters, a WhatsApp reply helper and a profile makeover.",
    footer: "AI kit for shops",
  },
];
