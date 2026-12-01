// Source prompt library for the import script only.
// Do not import this file from app code. It pulls in every prompt body
// (tens of megabytes). The website reads Postgres, or data/prompts-public.json
// for the free prompts, and never bundles this module.

import type { Prompt } from "../lib/prompt-types";
import { FREE_PROMPTS_PER_CATEGORY } from "../lib/prompt-categories";

import { ART_PROMPTS } from "../lib/prompts-data/art";
import { BUSINESS_PROMPTS } from "../lib/prompts-data/business";
import { DESIGN_PROMPTS } from "../lib/prompts-data/design";
import { FINANCE_PROMPTS } from "../lib/prompts-data/finance";
import { HR_PROMPTS } from "../lib/prompts-data/hr";
import { HEALTH_PROMPTS } from "../lib/prompts-data/health";
import { LEARNING_PROMPTS } from "../lib/prompts-data/learning";
import { LEGAL_PROMPTS } from "../lib/prompts-data/legal";
import { MARKETING_PROMPTS } from "../lib/prompts-data/marketing";
import { SEO_PROMPTS } from "../lib/prompts-data/seo";
import { SOCIAL_MEDIA_PROMPTS } from "../lib/prompts-data/social-media";
import { WRITING_PROMPTS } from "../lib/prompts-data/writing";
import { PHOTO_PROMPTS } from "../lib/prompts-data/photo";
import { COOKING_PROMPTS } from "../lib/prompts-data/cooking";
import { TRAVEL_PROMPTS } from "../lib/prompts-data/travel";
import { TECHNOLOGY_PROMPTS } from "../lib/prompts-data/technology";
import { SPORTS_PROMPTS } from "../lib/prompts-data/sports";
import { PARENTING_PROMPTS } from "../lib/prompts-data/parenting";
import { FARMING_PROMPTS } from "../lib/prompts-data/farming";
import { PHOTOGRAPHY_PROMPTS } from "../lib/prompts-data/photography";
import { MUSIC_PROMPTS } from "../lib/prompts-data/music";
import { HOME_LIVING_PROMPTS } from "../lib/prompts-data/home-living";
import { PETS_PROMPTS } from "../lib/prompts-data/pets";
import { FASHION_PROMPTS } from "../lib/prompts-data/fashion";
import { PERSONAL_GROWTH_PROMPTS } from "../lib/prompts-data/personal-growth";
import { REAL_ESTATE_PROMPTS } from "../lib/prompts-data/real-estate";
import { ENVIRONMENT_PROMPTS } from "../lib/prompts-data/environment";
import { FESTIVALS_PROMPTS } from "../lib/prompts-data/festivals";
import { TEACHING_PROMPTS } from "../lib/prompts-data/teaching";
import { LANGUAGES_PROMPTS } from "../lib/prompts-data/languages";
import { SCIENCE_PROMPTS } from "../lib/prompts-data/science";
import { HISTORY_PROMPTS } from "../lib/prompts-data/history";
import { MOVIES_PROMPTS } from "../lib/prompts-data/movies";
import { BOOKS_PROMPTS } from "../lib/prompts-data/books";
import { SHOPPING_PROMPTS } from "../lib/prompts-data/shopping";
import { VEHICLES_PROMPTS } from "../lib/prompts-data/vehicles";
import { WEDDINGS_PROMPTS } from "../lib/prompts-data/weddings";
import { ELDER_CARE_PROMPTS } from "../lib/prompts-data/elder-care";
import { PRODUCTIVITY_PROMPTS } from "../lib/prompts-data/productivity";
import { RELATIONSHIPS_PROMPTS } from "../lib/prompts-data/relationships";
import { PUBLIC_SPEAKING_PROMPTS } from "../lib/prompts-data/public-speaking";
import { CODING_PROMPTS } from "../lib/prompts-data/coding";
import { SAFETY_PROMPTS } from "../lib/prompts-data/safety";
import { GOVERNMENT_SCHEMES_PROMPTS } from "../lib/prompts-data/government-schemes";
import { HOME_REPAIR_PROMPTS } from "../lib/prompts-data/home-repair";
import { BEAUTY_PROMPTS } from "../lib/prompts-data/beauty";
import { EXAMS_PROMPTS } from "../lib/prompts-data/exams";
import { VOLUNTEERING_PROMPTS } from "../lib/prompts-data/volunteering";
import { ASTROLOGY_PROMPTS } from "../lib/prompts-data/astrology";
import { AYURVEDA_PROMPTS } from "../lib/prompts-data/ayurveda";
import { YOGA_PROMPTS } from "../lib/prompts-data/yoga";
import { TEMPLES_PROMPTS } from "../lib/prompts-data/temples";
import { CAREER_PROMPTS } from "../lib/prompts-data/career";
import { FREELANCING_PROMPTS } from "../lib/prompts-data/freelancing";
import { YOUTUBE_PROMPTS } from "../lib/prompts-data/youtube";
import { PODCASTING_PROMPTS } from "../lib/prompts-data/podcasting";
import { VISA_PROMPTS } from "../lib/prompts-data/visa";
import { MENTAL_HEALTH_PROMPTS } from "../lib/prompts-data/mental-health";
import { BAKING_PROMPTS } from "../lib/prompts-data/baking";
import { DANCE_PROMPTS } from "../lib/prompts-data/dance";
import { VIDEOGRAPHY_PROMPTS } from "../lib/prompts-data/videography";
import { GAMING_PROMPTS } from "../lib/prompts-data/gaming";
import { CHESS_PROMPTS } from "../lib/prompts-data/chess";
import { JOKES_PROMPTS } from "../lib/prompts-data/jokes";
import { SHAYARI_PROMPTS } from "../lib/prompts-data/shayari";
import { TAX_FILING_PROMPTS } from "../lib/prompts-data/tax-filing";
import { INVESTING_PROMPTS } from "../lib/prompts-data/investing";
import { SAVING_MONEY_PROMPTS } from "../lib/prompts-data/saving-money";
import { INSURANCE_PROMPTS } from "../lib/prompts-data/insurance";
import { LOANS_PROMPTS } from "../lib/prompts-data/loans";
import { UPI_PAYMENTS_PROMPTS } from "../lib/prompts-data/upi-payments";
import { RETIREMENT_PROMPTS } from "../lib/prompts-data/retirement";
import { ECOMMERCE_PROMPTS } from "../lib/prompts-data/ecommerce";
import { GOLD_PROMPTS } from "../lib/prompts-data/gold";
import { CRYPTO_PROMPTS } from "../lib/prompts-data/crypto";
import { ACCOUNTING_PROMPTS } from "../lib/prompts-data/accounting";
import { GST_PROMPTS } from "../lib/prompts-data/gst";
import { NEGOTIATION_PROMPTS } from "../lib/prompts-data/negotiation";
import { FITNESS_PROMPTS } from "../lib/prompts-data/fitness";
import { DIET_PROMPTS } from "../lib/prompts-data/diet";
import { WEIGHT_LOSS_PROMPTS } from "../lib/prompts-data/weight-loss";
import { SLEEP_PROMPTS } from "../lib/prompts-data/sleep";
import { DIABETES_PROMPTS } from "../lib/prompts-data/diabetes";
import { PREGNANCY_PROMPTS } from "../lib/prompts-data/pregnancy";
import { BABY_CARE_PROMPTS } from "../lib/prompts-data/baby-care";
import { CHILD_HEALTH_PROMPTS } from "../lib/prompts-data/child-health";
import { EYE_CARE_PROMPTS } from "../lib/prompts-data/eye-care";
import { DENTAL_PROMPTS } from "../lib/prompts-data/dental";
import { INTERIOR_DESIGN_PROMPTS } from "../lib/prompts-data/interior-design";
import { VASTU_PROMPTS } from "../lib/prompts-data/vastu";
import { FENG_SHUI_PROMPTS } from "../lib/prompts-data/feng-shui";
import { PEST_CONTROL_PROMPTS } from "../lib/prompts-data/pest-control";
import { PLUMBING_PROMPTS } from "../lib/prompts-data/plumbing";
import { ELECTRICAL_WORK_PROMPTS } from "../lib/prompts-data/electrical-work";
import { CARPENTRY_PROMPTS } from "../lib/prompts-data/carpentry";
import { HOUSE_PAINTING_PROMPTS } from "../lib/prompts-data/house-painting";
import { APPLIANCES_PROMPTS } from "../lib/prompts-data/appliances";
import { WATER_PROMPTS } from "../lib/prompts-data/water";
import { SOLAR_PROMPTS } from "../lib/prompts-data/solar";
import { SECURITY_PROMPTS } from "../lib/prompts-data/security";
import { MOVING_HOUSE_PROMPTS } from "../lib/prompts-data/moving-house";
import { HOUSEWARMING_PROMPTS } from "../lib/prompts-data/housewarming";
import { STREET_FOOD_PROMPTS } from "../lib/prompts-data/street-food";
import { SOUTH_INDIAN_FOOD_PROMPTS } from "../lib/prompts-data/south-indian-food";
import { NORTH_INDIAN_FOOD_PROMPTS } from "../lib/prompts-data/north-indian-food";
import { JAIN_FOOD_PROMPTS } from "../lib/prompts-data/jain-food";
import { VEGAN_FOOD_PROMPTS } from "../lib/prompts-data/vegan-food";
import { TIFFIN_PROMPTS } from "../lib/prompts-data/tiffin";
import { SNACKS_PROMPTS } from "../lib/prompts-data/snacks";
import { SWEETS_PROMPTS } from "../lib/prompts-data/sweets";
import { PICKLES_PROMPTS } from "../lib/prompts-data/pickles";
import { SPICES_PROMPTS } from "../lib/prompts-data/spices";
import { TEA_COFFEE_PROMPTS } from "../lib/prompts-data/tea-coffee";
import { JUICES_PROMPTS } from "../lib/prompts-data/juices";
import { FASTING_FOOD_PROMPTS } from "../lib/prompts-data/fasting-food";
import { RESTAURANT_FOOD_PROMPTS } from "../lib/prompts-data/restaurant-food";
import { FOOD_STORAGE_PROMPTS } from "../lib/prompts-data/food-storage";
import { TIRUMALA_PROMPTS } from "../lib/prompts-data/tirumala";
import { CHAR_DHAM_PROMPTS } from "../lib/prompts-data/char-dham";
import { KERALA_TRAVEL_PROMPTS } from "../lib/prompts-data/kerala-travel";
import { GOA_TRAVEL_PROMPTS } from "../lib/prompts-data/goa-travel";
import { DUBAI_TRAVEL_PROMPTS } from "../lib/prompts-data/dubai-travel";
import { SINGAPORE_TRAVEL_PROMPTS } from "../lib/prompts-data/singapore-travel";
import { THAILAND_TRAVEL_PROMPTS } from "../lib/prompts-data/thailand-travel";
import { EUROPE_TRAVEL_PROMPTS } from "../lib/prompts-data/europe-travel";
import { USA_TRAVEL_PROMPTS } from "../lib/prompts-data/usa-travel";
import { HILL_STATIONS_PROMPTS } from "../lib/prompts-data/hill-stations";
import { BEACHES_PROMPTS } from "../lib/prompts-data/beaches";
import { ROAD_TRIPS_PROMPTS } from "../lib/prompts-data/road-trips";
import { TRAIN_TRAVEL_PROMPTS } from "../lib/prompts-data/train-travel";
import { FLIGHT_TRAVEL_PROMPTS } from "../lib/prompts-data/flight-travel";
import { HONEYMOON_PROMPTS } from "../lib/prompts-data/honeymoon";
import { SOLO_TRAVEL_PROMPTS } from "../lib/prompts-data/solo-travel";
import { FAMILY_TRAVEL_PROMPTS } from "../lib/prompts-data/family-travel";
import { SENIOR_TRAVEL_PROMPTS } from "../lib/prompts-data/senior-travel";
import { BUDGET_TRAVEL_PROMPTS } from "../lib/prompts-data/budget-travel";
import { PASSPORT_PROMPTS } from "../lib/prompts-data/passport";
import { AADHAAR_PROMPTS } from "../lib/prompts-data/aadhaar";
import { DIWALI_PROMPTS } from "../lib/prompts-data/diwali";
import { HOLI_PROMPTS } from "../lib/prompts-data/holi";

export const PROMPTS: Prompt[] = [
  ...ART_PROMPTS,
  ...BUSINESS_PROMPTS,
  ...DESIGN_PROMPTS,
  ...FINANCE_PROMPTS,
  ...HR_PROMPTS,
  ...HEALTH_PROMPTS,
  ...LEARNING_PROMPTS,
  ...LEGAL_PROMPTS,
  ...MARKETING_PROMPTS,
  ...SEO_PROMPTS,
  ...SOCIAL_MEDIA_PROMPTS,
  ...WRITING_PROMPTS,
  ...PHOTO_PROMPTS,
  ...COOKING_PROMPTS,
  ...TRAVEL_PROMPTS,
  ...TECHNOLOGY_PROMPTS,
  ...SPORTS_PROMPTS,
  ...PARENTING_PROMPTS,
  ...FARMING_PROMPTS,
  ...PHOTOGRAPHY_PROMPTS,
  ...MUSIC_PROMPTS,
  ...HOME_LIVING_PROMPTS,
  ...PETS_PROMPTS,
  ...FASHION_PROMPTS,
  ...PERSONAL_GROWTH_PROMPTS,
  ...REAL_ESTATE_PROMPTS,
  ...ENVIRONMENT_PROMPTS,
  ...FESTIVALS_PROMPTS,
  ...TEACHING_PROMPTS,
  ...LANGUAGES_PROMPTS,
  ...SCIENCE_PROMPTS,
  ...HISTORY_PROMPTS,
  ...MOVIES_PROMPTS,
  ...BOOKS_PROMPTS,
  ...SHOPPING_PROMPTS,
  ...VEHICLES_PROMPTS,
  ...WEDDINGS_PROMPTS,
  ...ELDER_CARE_PROMPTS,
  ...PRODUCTIVITY_PROMPTS,
  ...RELATIONSHIPS_PROMPTS,
  ...PUBLIC_SPEAKING_PROMPTS,
  ...CODING_PROMPTS,
  ...SAFETY_PROMPTS,
  ...GOVERNMENT_SCHEMES_PROMPTS,
  ...HOME_REPAIR_PROMPTS,
  ...BEAUTY_PROMPTS,
  ...EXAMS_PROMPTS,
  ...VOLUNTEERING_PROMPTS,
  ...ASTROLOGY_PROMPTS,
  ...AYURVEDA_PROMPTS,
  ...YOGA_PROMPTS,
  ...TEMPLES_PROMPTS,
  ...CAREER_PROMPTS,
  ...FREELANCING_PROMPTS,
  ...YOUTUBE_PROMPTS,
  ...PODCASTING_PROMPTS,
  ...VISA_PROMPTS,
  ...MENTAL_HEALTH_PROMPTS,
  ...BAKING_PROMPTS,
  ...DANCE_PROMPTS,
  ...VIDEOGRAPHY_PROMPTS,
  ...GAMING_PROMPTS,
  ...CHESS_PROMPTS,
  ...JOKES_PROMPTS,
  ...SHAYARI_PROMPTS,
  ...TAX_FILING_PROMPTS,
  ...INVESTING_PROMPTS,
  ...SAVING_MONEY_PROMPTS,
  ...INSURANCE_PROMPTS,
  ...LOANS_PROMPTS,
  ...UPI_PAYMENTS_PROMPTS,
  ...RETIREMENT_PROMPTS,
  ...ECOMMERCE_PROMPTS,
  ...GOLD_PROMPTS,
  ...CRYPTO_PROMPTS,
  ...ACCOUNTING_PROMPTS,
  ...GST_PROMPTS,
  ...NEGOTIATION_PROMPTS,
  ...FITNESS_PROMPTS,
  ...DIET_PROMPTS,
  ...WEIGHT_LOSS_PROMPTS,
  ...SLEEP_PROMPTS,
  ...DIABETES_PROMPTS,
  ...PREGNANCY_PROMPTS,
  ...BABY_CARE_PROMPTS,
  ...CHILD_HEALTH_PROMPTS,
  ...EYE_CARE_PROMPTS,
  ...DENTAL_PROMPTS,
  ...INTERIOR_DESIGN_PROMPTS,
  ...VASTU_PROMPTS,
  ...FENG_SHUI_PROMPTS,
  ...PEST_CONTROL_PROMPTS,
  ...PLUMBING_PROMPTS,
  ...ELECTRICAL_WORK_PROMPTS,
  ...CARPENTRY_PROMPTS,
  ...HOUSE_PAINTING_PROMPTS,
  ...APPLIANCES_PROMPTS,
  ...WATER_PROMPTS,
  ...SOLAR_PROMPTS,
  ...SECURITY_PROMPTS,
  ...MOVING_HOUSE_PROMPTS,
  ...HOUSEWARMING_PROMPTS,
  ...STREET_FOOD_PROMPTS,
  ...SOUTH_INDIAN_FOOD_PROMPTS,
  ...NORTH_INDIAN_FOOD_PROMPTS,
  ...JAIN_FOOD_PROMPTS,
  ...VEGAN_FOOD_PROMPTS,
  ...TIFFIN_PROMPTS,
  ...SNACKS_PROMPTS,
  ...SWEETS_PROMPTS,
  ...PICKLES_PROMPTS,
  ...SPICES_PROMPTS,
  ...TEA_COFFEE_PROMPTS,
  ...JUICES_PROMPTS,
  ...FASTING_FOOD_PROMPTS,
  ...RESTAURANT_FOOD_PROMPTS,
  ...FOOD_STORAGE_PROMPTS,
  ...TIRUMALA_PROMPTS,
  ...CHAR_DHAM_PROMPTS,
  ...KERALA_TRAVEL_PROMPTS,
  ...GOA_TRAVEL_PROMPTS,
  ...DUBAI_TRAVEL_PROMPTS,
  ...SINGAPORE_TRAVEL_PROMPTS,
  ...THAILAND_TRAVEL_PROMPTS,
  ...EUROPE_TRAVEL_PROMPTS,
  ...USA_TRAVEL_PROMPTS,
  ...HILL_STATIONS_PROMPTS,
  ...BEACHES_PROMPTS,
  ...ROAD_TRIPS_PROMPTS,
  ...TRAIN_TRAVEL_PROMPTS,
  ...FLIGHT_TRAVEL_PROMPTS,
  ...HONEYMOON_PROMPTS,
  ...SOLO_TRAVEL_PROMPTS,
  ...FAMILY_TRAVEL_PROMPTS,
  ...SENIOR_TRAVEL_PROMPTS,
  ...BUDGET_TRAVEL_PROMPTS,
  ...PASSPORT_PROMPTS,
  ...AADHAAR_PROMPTS,
  ...DIWALI_PROMPTS,
  ...HOLI_PROMPTS,
];

// Free prompts only (25 per category, IDs 1-25). Defined after PROMPTS so the
// array exists when this is evaluated.
export const FREE_PROMPTS_SOURCE: Prompt[] = PROMPTS.filter(
  (p) => Number(p.id.split("-").pop()) <= FREE_PROMPTS_PER_CATEGORY
);


export function sortKeyOf(id: string): number {
  const n = Number(id.split("-").pop());
  return Number.isFinite(n) ? n : 0;
}

export function isFreeSourcePrompt(p: Prompt): boolean {
  return sortKeyOf(p.id) > 0 && sortKeyOf(p.id) <= FREE_PROMPTS_PER_CATEGORY;
}
