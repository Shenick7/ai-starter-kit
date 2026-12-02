// Two-level browse: a handful of groups, then the categories inside one group.
// New JSONL rows can name a group. Known slugs fall into a group by topic.
// Anything else lands in "more" so a new category still has a home.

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
  { slug: "more", name: "More", emoji: "✨", blurb: "Everything else.", sort: 120 },
];

const BY_SLUG = new Map(PROMPT_GROUPS.map((g) => [g.slug, g]));

const RULES: [RegExp, string][] = [
  [/food|cook|bake|tiffin|snack|sweet|pickle|spice|juice|tea-coffee|fasting|restaurant/, "food"],
  [/travel|beach|hill-station|road-trip|honeymoon|visa|passport|tirumala|char-dham/, "travel-trips"],
  [/finance|invest|saving-money|insurance|loan|upi|retirement|gold|crypto|tax|account|gst|shop/, "money"],
  [/health|fitness|diet|weight|sleep|diabetes|pregnan|baby|child-health|eye-care|dental|ayur|yoga|mental/, "health-body"],
  [/home|plumb|electric|carpent|house-paint|appliance|solar|security|vastu|feng|pest|^water$|housewarm|moving/, "home"],
  [/learn|exam|teach|language|science|history|coding|math|english|hindi|tamil|sanskrit|geograph|civic|econom|typing|handwrit|memory|debate|quiz|sign-language/, "learn"],
  [/business|^hr$|market|seo|social|writing|ecommerce|freelanc|career|youtube|podcast|blog|legal|negotiat|speaking/, "work"],
  [/parent|relation|wedding|elder/, "family"],
  [/festival|astro|hindu|islam|christ|sikh|jainism|buddh|diwali|holi|christmas|eid|navratri|ramadan|pongal|onam|raksha|karva|ganesh|janmashtami|shivratri|bhajan|mantra|meditat|spirit/, "faith"],
  [/art|design|photo|fashion|interior|rangoli|mehndi|calligraph|embroid|knit|potter|candle|soap|origami|flower|video|music|dance|guitar|piano|tabla/, "create"],
  [/pet|vehicle|farm|environment|book|movie|joke|shayari|chess|gaming|sport|story|productiv|personal-growth|safety|government|volunteer|real-estate|technology|aadhaar/, "life"],
];

export function groupForSlug(slug: string): PromptGroup {
  const s = slug.toLowerCase();
  for (const [re, id] of RULES) {
    if (re.test(s)) return BY_SLUG.get(id) || PROMPT_GROUPS[PROMPT_GROUPS.length - 1];
  }
  return BY_SLUG.get("more")!;
}

export function groupBySlug(slug: string): PromptGroup | undefined {
  return BY_SLUG.get(slug);
}
