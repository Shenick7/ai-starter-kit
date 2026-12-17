// Links from the hand-written category pages (data/prompt-categories.json)
// to the /learn guides that cover the same need. Up to 3 guides per
// category, most specific first. Category pages show them on page 1.
import { guideBySlug } from "./all-guides";
import type { Guide } from "./guides";

const P = "chatgpt-prompts-for-";
const TRIP = ["how-to-use-ai-to-plan-a-trip-in-india", `${P}hotels-and-homestays`, `${P}travel-agents`];
const CHECK_HEALTH = ["how-to-check-if-ai-information-is-true"];

export const CATEGORY_GUIDES: Record<string, string[]> = {
  business: ["best-ai-tools-for-small-business-in-india", `${P}business-plans`, `${P}customer-support`],
  marketing: [`${P}sales-emails`, `${P}instagram-captions`, `${P}blog-writing`],
  seo: [`${P}blog-writing`, `${P}online-sellers`, `${P}product-descriptions`],
  "social-media": [`${P}instagram-captions`, "best-free-ai-tools-for-youtube-and-instagram-in-india", `${P}youtubers`],
  "festival-offer-post": ["best-ai-tools-for-whatsapp-business-in-india", "chatgpt-prompts-in-tamil-for-shop-owners", `${P}retail-shop`],
  writing: [`${P}professional-emails`, `${P}blog-writing`, "how-to-write-a-good-prompt"],
  blogging: [`${P}blog-writing`],
  hr: [`${P}hr-and-recruiters`, "how-to-use-ai-for-job-search-in-india", "how-to-make-a-resume-with-ai-in-india"],
  health: [`${P}doctors-and-clinics`, ...CHECK_HEALTH],
  dental: [`${P}doctors-and-clinics`, ...CHECK_HEALTH],
  "eye-care": CHECK_HEALTH,
  "child-health": CHECK_HEALTH,
  pregnancy: CHECK_HEALTH,
  diabetes: CHECK_HEALTH,
  "mental-health": CHECK_HEALTH,
  legal: [`${P}lawyers`, "how-to-check-if-ai-information-is-true"],
  finance: [`${P}accountants`, `${P}business-plans`],
  accounting: [`${P}accountants`, `${P}excel-formulas`],
  "tax-filing": [`${P}accountants`],
  gst: [`${P}accountants`],
  insurance: [`${P}insurance-agents`],
  photo: ["best-ai-tools-for-photo-editing-in-india", `${P}photographers`],
  photography: [`${P}photographers`, "best-ai-tools-for-photo-editing-in-india"],
  videography: [`${P}youtubers`],
  youtube: [`${P}youtubers`, "best-free-ai-tools-for-youtube-and-instagram-in-india"],
  podcasting: [`${P}youtubers`],
  learning: ["best-ai-tools-for-homework-help-in-india", "best-free-ai-tools-for-students-in-india", "ai-study-plan-prompts-for-exams"],
  exams: ["best-ai-tools-for-homework-help-in-india", "best-free-ai-tools-for-students-in-india", "ai-study-plan-prompts-for-exams"],
  maths: ["best-ai-tools-for-homework-help-in-india"],
  teaching: [`${P}lesson-plans`, "best-ai-tools-for-teachers-in-india", `${P}tuition-classes`],
  english: ["ai-tools-for-learning-english-in-india"],
  languages: ["ai-tools-for-learning-english-in-india"],
  technology: [`${P}excel-formulas`, "what-is-ai", "first-week-with-chatgpt"],
  coding: ["chatgpt-vs-gemini-which-is-best-for-beginners-in-india", "is-the-free-plan-enough"],
  productivity: [`${P}excel-formulas`, `${P}professional-emails`, "first-week-with-chatgpt"],
  "public-speaking": ["best-ai-tool-for-making-slides-in-india"],
  career: ["how-to-make-a-resume-with-ai-in-india", "how-to-use-ai-for-job-search-in-india", `${P}freelancers`],
  freelancing: [`${P}freelancers`, `${P}sales-emails`, "how-to-make-a-resume-with-ai-in-india"],
  negotiation: [`${P}sales-emails`],
  ecommerce: [`${P}online-sellers`, `${P}product-descriptions`, `${P}retail-shop`],
  "real-estate": [`${P}real-estate-agents`, `${P}interior-designers`],
  "interior-design": [`${P}interior-designers`],
  fashion: [`${P}clothing-boutique`],
  beauty: [`${P}beauty-salon`],
  fitness: [`${P}fitness-trainers`],
  weddings: [`${P}event-planners`, `${P}photographers`],
  baking: [`${P}bakery-business`],
  sweets: [`${P}bakery-business`],
  "restaurant-food": [`${P}restaurants`],
  "street-food": [`${P}restaurants`],
  "government-schemes": ["how-to-check-if-ai-information-is-true"],
  vehicles: [`${P}two-wheeler-parts-shops`],
  "vehicle-service-schedule": [`${P}two-wheeler-parts-shops`],
  travel: TRIP,
  "hill-stations": TRIP,
  beaches: TRIP,
  "road-trips": TRIP,
  honeymoon: TRIP,
  "solo-travel": TRIP,
  "family-travel": TRIP,
  "senior-travel": TRIP,
  "budget-travel": TRIP,
  "kerala-travel": TRIP,
  "goa-travel": TRIP,
  "dubai-travel": TRIP,
  "singapore-travel": TRIP,
  "thailand-travel": TRIP,
  "europe-travel": TRIP,
  "usa-travel": TRIP,
};

export function guidesForCategory(slug: string): Guide[] {
  return (CATEGORY_GUIDES[slug] ?? []).flatMap((s) => {
    const g = guideBySlug(s);
    return g ? [g] : [];
  });
}
