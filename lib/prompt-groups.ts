// Two-level browse: a handful of groups, then the categories inside one group.
// New JSONL rows can name a group. Known slugs fall into a group by topic.
// Anything else lands in "more" so a new category still has a home.
//
// data/category-groups.json is the reviewed slug -> group map for every
// category in prompt_categories (11,216 on 2026-12-12, counting the ones
// with no prompts yet). It wins over the keyword rules below and over a
// group named in a source row, because the rules match substrings
// ("german" put german-shepherd under Learn, "card" put greeting cards
// under Money). The rules only place slugs the map lacks.
import groupMap from "../data/category-groups.json";

export type PromptGroup = { slug: string; name: string; emoji: string; blurb: string; sort: number };

export const PROMPT_GROUPS: PromptGroup[] = [
  { slug: "create", name: "Create", emoji: "🎨", blurb: "Art, design, music and making things.", sort: 10 },
  { slug: "food", name: "Food", emoji: "🍳", blurb: "Cooking, baking and what to eat.", sort: 20 },
  { slug: "travel-trips", name: "Travel", emoji: "✈️", blurb: "Trips, tickets and getting there.", sort: 30 },
  { slug: "money", name: "Money", emoji: "💰", blurb: "Budgets, tax, saving and shopping.", sort: 40 },
  { slug: "health-body", name: "Health", emoji: "💪", blurb: "Body, food, sleep and calm.", sort: 50 },
  { slug: "home", name: "Home", emoji: "🏠", blurb: "The house, repairs and daily living.", sort: 60 },
  { slug: "learn", name: "Learn", emoji: "📚", blurb: "Study, languages and skills.", sort: 70 },
  { slug: "work", name: "Work", emoji: "💼", blurb: "Business, jobs and writing.", sort: 80 },
  { slug: "family", name: "Family", emoji: "👨‍👩‍👧", blurb: "Parents, relationships and celebrations.", sort: 90 },
  { slug: "faith", name: "Faith & festivals", emoji: "🪔", blurb: "Festivals, worship and quiet time.", sort: 100 },
  { slug: "life", name: "Everyday life", emoji: "🌱", blurb: "Habits, fun, pets and the world around you.", sort: 110 },
  { slug: "sports-fitness", name: "Sports", emoji: "🏅", blurb: "Cricket, football, fitness training and outdoor sports.", sort: 115 },
  { slug: "animals", name: "Animals", emoji: "🐾", blurb: "Animals and wildlife.", sort: 118 },
  { slug: "more", name: "More", emoji: "✨", blurb: "Everything else.", sort: 120 },
];

const BY_SLUG = new Map(PROMPT_GROUPS.map((g) => [g.slug, g]));

const OVERRIDES: Readonly<Record<string, string>> = groupMap;

// The reviewed group for a known category, or undefined for a slug the
// map does not list (a brand-new category).
export function groupOverride(slug: string): PromptGroup | undefined {
  const id = OVERRIDES[slug.toLowerCase()];
  return id ? BY_SLUG.get(id) : undefined;
}

// Every slug in the reviewed map, for the regroup script and tests.
export function reviewedGroupMap(): Readonly<Record<string, string>> {
  return OVERRIDES;
}

const RULES: [RegExp, string][] = [
  [/food|cook|bake|tiffin|snack|sweet|pickle|spice|juice|tea-coffee|fasting|restaurant|cuisine|baking/, "food"],
  [/travel|beach|hill-station|road-trip|honeymoon|visa|passport|tirumala|char-dham|ajmer-sharif|amarnath|ayodhya|badrinath|dwarka|gangotri|kashi|kedarnath|sabarimala|shirdi|somnath|vaishno-devi|yamunotri|temples|yatra|pushkar-fair/, "travel-trips"],
  [/finance|invest|saving-money|insurance|loan|upi|retirement|gold|crypto|tax|account|gst|shop/, "money"],
  [/health|fitness|diet|weight|sleep|diabetes|pregnan|baby|child-health|eye-care|dental|ayur|yoga|mental|care$|donation|acne|anaemia|asthma|cholesterol|dengue|migraine|thyroid|typhoid|pain$/, "health-body"],
  [/home|plumb|electric|carpent|house-paint|appliance|solar|security|vastu|feng|pest|^water$|housewarm|moving|repair|garden|laundry|plants/, "home"],
  [/learn|exam|teach|language|science|history|coding|math|english|hindi|tamil|sanskrit|geograph|civic|econom|typing|handwrit|memory|debate|quiz|sign-language|prep|arabic|chinese|dogri|french|german|italian|japanese|kannada|konkani|korean|maithili|malayalam|marathi|portuguese|russian|spanish|telugu|urdu|biology|chemistry|physics/, "learn"],
  [/business|^hr$|market|seo|social|writing|ecommerce|freelanc|career|youtube|podcast|blog|legal|negotiat|speaking|google/, "work"],
  [/parent|relation|wedding|elder|family|birthday/, "family"],
  [/festival|astro|hindu|islam|christ|sikh|jainism|buddh|diwali|holi|christmas|eid|navratri|ramadan|pongal|onam|raksha|karva|ganesh|janmashtami|shivratri|bhajan|mantra|meditat|spirit/, "faith"],
  [/art|design|photo|fashion|interior|rangoli|mehndi|calligraph|embroid|knit|potter|candle|soap|origami|flower|video|music|dance|guitar|piano|tabla|painting|ballet|bansuri|bhangra|bharatanatyam|dhol|drums|flute|harmonium|kathak|kuchipudi|mohiniyattam|mridangam|odissi|sitar|veena|violin/, "create"],
  [/pet|vehicle|farm|environment|book|movie|joke|shayari|chess|gaming|sport|story|productiv|personal-growth|safety|government|volunteer|real-estate|technology|aadhaar|certificate|schemes|games|bike|driving|scooter|car-|scholarship/, "life"],
  [/aerobics|archery|badminton|basketball|bowling|boxing|cricket|crossfit|cycling|fencing|football|golf|gymnastics|hockey|ice-skating|judo|kabaddi|karate|kho-kho|marathon|pilates|running|shooting|skateboarding|skating|squash|surfing|swimming|table-tennis|taekwondo|tennis|triathlon|volleyball|wrestling|zumba|training|baseball|handball|kayaking|rafting|rugby|scuba-diving|softball|trekking/, "sports-fitness"],
  [/bears|birds|buffaloes|cats|cows|deer|dogs|ducks|elephants|foxes|frogs|goats|hamsters|horses|lions|monkeys|parrots|pigeons|pigs|rabbits|sheep|snakes|tigers|turtles|ants|bees|butterflies|spiders|aquarium/, "animals"],
];

export function groupForSlug(slug: string): PromptGroup {
  const reviewed = groupOverride(slug);
  if (reviewed) return reviewed;
  const s = slug.toLowerCase();
  for (const [re, id] of RULES) {
    if (re.test(s)) return BY_SLUG.get(id) || PROMPT_GROUPS[PROMPT_GROUPS.length - 1];
  }
  return BY_SLUG.get("more")!;
}

export function groupBySlug(slug: string): PromptGroup | undefined {
  return BY_SLUG.get(slug);
}
