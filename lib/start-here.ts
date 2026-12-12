// "Start here": 50 hand-picked prompts for small business owners.
//
// Every prompt comes from one of the hand-written business guides
// (lib/prompt-guides.ts and lib/prompt-guides-2.ts), so the text lives in one
// place and the page links back to the guide it came from. This file only
// picks and groups them. A test checks that every pick still resolves.
import type { Guide } from "./guides";
import { PROMPT_GUIDES } from "./prompt-guides";

export type StartPick = { guide: string; title: string };
export type StartSection = { id: string; heading: string; intro: string; picks: StartPick[] };
export type StartPrompt = { id: string; title: string; text: string; answer?: string; guideSlug: string; guideTitle: string };
export type ResolvedStartSection = Omit<StartSection, "picks"> & { prompts: StartPrompt[] };

const g = (slug: string) => `chatgpt-prompts-for-${slug}`;

export const START_SECTIONS: StartSection[] = [
  {
    id: "customers",
    heading: "Reply to customers on WhatsApp",
    intro: "Enquiries, bookings and follow-ups, answered in a minute.",
    picks: [
      { guide: g("bakery-business"), title: "Custom cake enquiry reply" },
      { guide: g("clothing-boutique"), title: "Size help reply" },
      { guide: g("beauty-salon"), title: "Booking reply" },
      { guide: g("retail-shop"), title: "WhatsApp order confirmation" },
      { guide: g("travel-agents"), title: "Quote follow-up" },
      { guide: g("photographers"), title: "Booking enquiry reply" },
      { guide: g("hotels-and-homestays"), title: "Guest question reply" },
      { guide: g("product-descriptions"), title: "Buyer question reply" },
      { guide: g("real-estate-agents"), title: "Buyer follow-up message" },
      { guide: g("doctors-and-clinics"), title: "Appointment reminder" },
    ],
  },
  {
    id: "reviews",
    heading: "Reviews and complaints",
    intro: "Calm, honest replies that keep the customer.",
    picks: [
      { guide: g("restaurants"), title: "Reply to a negative review" },
      { guide: g("hotels-and-homestays"), title: "Review reply" },
      { guide: g("doctors-and-clinics"), title: "Reply to a patient review" },
      { guide: g("online-sellers"), title: "Customer complaint reply" },
      { guide: g("customer-support"), title: "Upset customer reply" },
      { guide: g("customer-support"), title: "Delay notice" },
      { guide: g("customer-support"), title: "Tone check" },
      { guide: g("online-sellers"), title: "Review request" },
    ],
  },
  {
    id: "posts",
    heading: "Instagram posts and WhatsApp Status",
    intro: "A week of posts in the time it takes to make tea.",
    picks: [
      { guide: g("bakery-business"), title: "Seven Instagram captions" },
      { guide: g("clothing-boutique"), title: "New arrival caption" },
      { guide: g("instagram-captions"), title: "Captions in your voice" },
      { guide: g("instagram-captions"), title: "Reel hook and script" },
      { guide: g("instagram-captions"), title: "Hashtag set" },
      { guide: g("instagram-captions"), title: "Week of post ideas" },
      { guide: g("beauty-salon"), title: "Bridal package post" },
      { guide: g("tuition-classes"), title: "Admission post" },
      { guide: g("retail-shop"), title: "Weekly offer poster" },
      { guide: g("real-estate-agents"), title: "Weekly real estate posts" },
    ],
  },
  {
    id: "offers",
    heading: "Offers, festivals and prices",
    intro: "Plan the offer, check the margin, send the broadcast.",
    picks: [
      { guide: g("bakery-business"), title: "Festival offer plan" },
      { guide: g("bakery-business"), title: "Price a new bakery item" },
      { guide: g("restaurants"), title: "Slow-day promotion" },
      { guide: g("clothing-boutique"), title: "Sale broadcast" },
      { guide: g("beauty-salon"), title: "Festive offer message" },
      { guide: g("fitness-trainers"), title: "Membership offer" },
      { guide: g("retail-shop"), title: "Festival stock plan" },
      { guide: g("business-plans"), title: "Break-even maths" },
    ],
  },
  {
    id: "selling-online",
    heading: "Sell online",
    intro: "Listings for Amazon, Flipkart, Meesho, Zomato or your own site.",
    picks: [
      { guide: g("product-descriptions"), title: "Full product listing" },
      { guide: g("product-descriptions"), title: "Improve an existing description" },
      { guide: g("product-descriptions"), title: "Buyer search words" },
      { guide: g("online-sellers"), title: "Marketplace product title" },
      { guide: g("online-sellers"), title: "Five listing bullet points" },
      { guide: g("restaurants"), title: "Delivery app listing" },
    ],
  },
  {
    id: "running-the-shop",
    heading: "Money, staff and the back office",
    intro: "Suppliers, payments, hiring and spreadsheets.",
    picks: [
      { guide: g("retail-shop"), title: "Supplier message" },
      { guide: g("freelancers"), title: "Payment reminder" },
      { guide: g("tuition-classes"), title: "Fee reminder" },
      { guide: g("fitness-trainers"), title: "Win-back message" },
      { guide: g("excel-formulas"), title: "Formula from plain words" },
      { guide: g("excel-formulas"), title: "Summary report" },
      { guide: g("hr-and-recruiters"), title: "Job description" },
      { guide: g("business-plans"), title: "One-page business plan" },
    ],
  },
];

function findPrompt(guides: Guide[], pick: StartPick): StartPrompt {
  const guide = guides.find((x) => x.slug === pick.guide);
  if (!guide) throw new Error(`Start here: no guide ${pick.guide}`);
  const block = guide.body.find((b) => b.prompt?.title === pick.title);
  if (!block?.prompt) throw new Error(`Start here: no prompt "${pick.title}" in ${pick.guide}`);
  return {
    id: `start-${guide.slug}-${pick.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    title: block.prompt.title,
    text: block.prompt.text,
    ...(block.prompt.answer ? { answer: block.prompt.answer } : {}),
    guideSlug: guide.slug,
    guideTitle: guide.title,
  };
}

export function resolveStartSections(guides: Guide[] = PROMPT_GUIDES): ResolvedStartSection[] {
  return START_SECTIONS.map(({ picks, ...s }) => ({ ...s, prompts: picks.map((p) => findPrompt(guides, p)) }));
}

export const START_PROMPT_COUNT = START_SECTIONS.reduce((n, s) => n + s.picks.length, 0);
