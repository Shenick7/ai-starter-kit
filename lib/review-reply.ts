// Google review reply maker: the owner pastes a review and picks the stars,
// and gets a ready prompt for a calm, honest reply. Built in the browser;
// nothing is stored or sent. Our own wording.

export type ReviewInput = {
  shopName: string;
  stars: string; // "1".."5"
  review: string;
  contact: string; // optional phone or WhatsApp number to take it offline
  language: string;
};

export const REVIEW_MAX = 800;
export const SHORT_MAX = 120;

export const REVIEW_LANGUAGES = [
  "Same language as the review",
  "English",
  "Tamil",
  "Tamil and English",
  "Hindi",
  "Hindi and English",
  "Telugu",
  "Kannada",
  "Malayalam",
] as const;

export const DEFAULT_REVIEW_INPUT: ReviewInput = {
  shopName: "",
  stars: "2",
  review: "",
  contact: "",
  language: "Same language as the review",
};

function clean(value: string, max: number): string {
  return value.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, max).trim();
}

export function starsOf(input: ReviewInput): number {
  const n = Number.parseInt(input.stars, 10);
  return Number.isFinite(n) && n >= 1 && n <= 5 ? n : 3;
}

export function buildReviewReplyPrompt(input: ReviewInput): string {
  const shop = clean(input.shopName, SHORT_MAX) || "[your shop name]";
  const review = clean(input.review, REVIEW_MAX) || "[paste the customer's review here]";
  const contact = clean(input.contact, SHORT_MAX);
  const stars = starsOf(input);
  const language = (REVIEW_LANGUAGES as readonly string[]).includes(input.language) ? input.language : REVIEW_LANGUAGES[0];

  const lines = [
    `I own ${shop}. A customer left this ${stars}-star Google review:`,
    "",
    `"""${review}"""`,
    "",
    "Write 2 short replies I can post as the owner, under 80 words each. One warm, one more formal.",
    `Language: ${language === REVIEW_LANGUAGES[0] ? "the same language the review is written in" : language}. Simple, polite, everyday words.`,
    "Rules:",
    "- Thank them by name if the review shows a name. Mention one specific thing they wrote, so it doesn't sound copy-pasted.",
  ];
  if (stars <= 3) {
    lines.push(
      "- Say sorry for their experience without arguing or blaming them. Do not admit to anything the review doesn't say.",
      contact
        ? `- Invite them to talk to us directly so we can put it right: ${contact}.`
        : "- Invite them to talk to us directly so we can put it right: [your phone or WhatsApp number].",
      "- Do not share any private details about the customer or their order in public.",
    );
  } else {
    lines.push("- Invite them back with one friendly line. No hard selling.");
  }
  lines.push(
    "- Do not offer money, discounts or gifts in return for the review or for changing it.",
    "- Do not make up facts about my shop, prices or policies.",
  );
  return lines.join("\n");
}
