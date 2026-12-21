import type { Faq } from "./faq";

export type CategoryFaqPrompt = {
  title: string;
  text: string;
};

export type CategoryFaqInput = {
  slug: string;
  name: string;
  groupName?: string | null;
  promptCount: number;
  prompts: readonly CategoryFaqPrompt[];
};

/** Top non-priority GSC pages in the Q1 2027 FAQ pilot. */
export const PILOT_CATEGORY_FAQ_SLUGS = [
  "tatkal-booking",
  "aadhaar-update",
  "annaprashan-ceremony",
  "bus-travel-india",
  "mutual-fund-basics",
] as const;

export type PilotCategoryFaqSlug = (typeof PILOT_CATEGORY_FAQ_SLUGS)[number];

const FREE_AND_LICENSE =
  "Yes. The prompts on this page are free to read and copy, with no sign-up. You may share them under CC BY 4.0 if you credit AI Starter Kit and link to aikitstart.com.";

const PILOT_FAQS: Record<PilotCategoryFaqSlug, Faq[]> = {
  "tatkal-booking": [
    {
      q: "How should I use these Tatkal booking prompts before the IRCTC window opens?",
      a: "Copy a checklist or timing prompt, fill in the [bracketed] train, date, class, and passenger slots, then paste it into ChatGPT, Claude, Gemini, or Grok. Use the draft to prepare names, ID proof, and a backup train. Always confirm the live fare, availability, and rules on IRCTC before you pay.",
    },
    {
      q: "Can these prompts book a Tatkal ticket or check live seat availability?",
      a: "No. They help you plan the booking steps, passenger list, and fallback routes. They cannot log in to IRCTC, hold a berth, or see live inventory. Treat every AI answer as a draft and finish the booking yourself on the official IRCTC site or app.",
    },
    {
      q: "What Tatkal tasks do the prompts on this page cover?",
      a: "The page includes planning prompts for morning and evening Tatkal windows, exam and wedding trips, cancellation and refund questions, and first-time traveller checklists. Open a prompt, replace the slots with your journey details, and keep a second train ready in case the first choice fails.",
    },
    {
      q: "Are the Tatkal booking prompts free to copy?",
      a: FREE_AND_LICENSE,
    },
  ],
  "aadhaar-update": [
    {
      q: "How can I use these Aadhaar update prompts without sharing sensitive IDs?",
      a: "Describe the change you need — address, mobile number, or a visit to a centre — and leave out the Aadhaar number, OTP, and document scans. Paste the prompt into your AI tool, then complete the actual update on the official UIDAI website or at an authorised centre.",
    },
    {
      q: "Will an AI prompt update my Aadhaar record for me?",
      a: "No. These prompts draft checklists, emails, and visit plans. They cannot submit an Aadhaar correction, read an OTP, or confirm that UIDAI accepted a change. Check the official status page after you apply.",
    },
    {
      q: "Which Aadhaar update jobs are these prompts written for?",
      a: "Typical prompts cover a flat or street address change, PAN linking notes, a first adult Aadhaar for a household, pension-related corrections, and a polite follow-up if a centre visit is delayed. Replace the [city] and [mobile number] slots with your own details, and keep OTPs out of the chat.",
    },
    {
      q: "Are the Aadhaar update prompts free to copy?",
      a: FREE_AND_LICENSE,
    },
  ],
  "annaprashan-ceremony": [
    {
      q: "How do I use an Annaprashan ceremony prompt for a family gathering?",
      a: "Pick a checklist, invitation, or day-plan prompt, fill in the baby's age, guest count, venue, and food notes, then paste it into ChatGPT, Claude, Gemini, or Grok. Edit the draft so it matches your family's customs before you send invitations or brief relatives.",
    },
    {
      q: "Do these prompts decide the muhurat or the religious steps for me?",
      a: "No. They help you organise guests, food, photos, and a simple running order. Ask your family elders or priest for the ceremony timing and rituals, and keep the baby's comfort ahead of a long programme.",
    },
    {
      q: "What Annaprashan planning tasks are covered on this page?",
      a: "You will find host checklists, drafts for grandparents and godparents, hall or garden gathering notes, and short explanations of the first-food ceremony for first-time families. Use one prompt for the plan, then a second prompt if you need a shorter WhatsApp note for relatives.",
    },
    {
      q: "Are the Annaprashan ceremony prompts free to copy?",
      a: FREE_AND_LICENSE,
    },
  ],
  "bus-travel-india": [
    {
      q: "How do I use these bus travel prompts before I book a ticket?",
      a: "Copy a booking, boarding, or night-journey prompt, fill in the route, date, and number of travellers, then paste it into your AI tool. Use the answer to compare sleeper vs seater needs, rest stops, and what to pack. Confirm the operator, boarding point, and fare on the booking site before you pay.",
    },
    {
      q: "Can these prompts reserve a bus seat or show live departure times?",
      a: "No. They draft checklists and questions to ask. They cannot book a ticket, hold a seat, or see live delays. Check the operator app or counter for the final boarding point, especially on overnight routes.",
    },
    {
      q: "What kinds of India bus trips do these prompts cover?",
      a: "The page includes prompts for round-trip booking, senior citizen travel, recliner or sleeper comfort, highway dhaba stops, bus-stand navigation, and night versus day journeys. Start with the trip type that matches yours, then ask a follow-up for luggage, meals, or a return-leg boarding point.",
    },
    {
      q: "Are the bus travel prompts free to copy?",
      a: FREE_AND_LICENSE,
    },
  ],
  "mutual-fund-basics": [
    {
      q: "How should a beginner use these mutual fund prompts?",
      a: "Copy a SIP, goal-calculator, or first-investment prompt, fill in the monthly amount, time horizon, and goal, then paste it into ChatGPT, Claude, Gemini, or Grok. Use the draft to list questions for a SEBI-registered adviser or the fund documents. Do not treat the chat as personal investment advice.",
    },
    {
      q: "Will these prompts pick a mutual fund or guarantee returns?",
      a: "No. They explain terms, organise a savings goal, and help you compare questions such as expense ratio, lock-in, and risk. They cannot recommend a specific fund for your situation or promise a return. Read the scheme documents and check current rules before you invest.",
    },
    {
      q: "What mutual fund basics do the prompts on this page cover?",
      a: "You will find beginner prompts for goal calculators, monthly SIP planning, first-time investor questions, and notes for families or retirees. Replace the rupee amount and years-left slots with your own numbers, then ask one follow-up if a term in the answer is unclear.",
    },
    {
      q: "Are the mutual fund basics prompts free to copy?",
      a: FREE_AND_LICENSE,
    },
  ],
};

function isPilotSlug(slug: string): slug is PilotCategoryFaqSlug {
  return (PILOT_CATEGORY_FAQ_SLUGS as readonly string[]).includes(slug);
}

/**
 * Hand-crafted FAQs for the 5-page non-priority pilot. Every other category
 * returns an empty list so templated FAQ copy is not rolled out sitewide.
 */
export function buildCategoryFaqs(input: CategoryFaqInput): Faq[] {
  if (input.prompts.length === 0) return [];
  if (!isPilotSlug(input.slug)) return [];
  return PILOT_FAQS[input.slug];
}
