// Off-topic "Jain food option" lines (prompt quality cleanup, Dec 2026).
//
// A template filler added Jain food sentences to prompts where they do not
// belong: "share a jain food option with the team" in a Chinese restaurant
// business, "ask about jain options at each stop" on an Alaska cruise, a
// Jain-friendly version of chicken tikka. This module decides, sentence by
// sentence, which Jain lines to drop. It is pure: no database access.
//
// What it keeps:
// - every line in a category that is about Jain food, temples or festivals
// - the first sentence of a prompt (that is the ask itself; a prompt whose
//   first sentence is stock filler is reported for a rewrite, never cut)
// - ordinary Jain notes in food, travel, faith, family, life, health and home
//   prompts, like "skip onion and garlic for a jain version"
//
// What it drops (only outside Jain categories, never the first sentence):
// - template:      short "<verb> a jain food option <tail>" lines
// - travel-filler: the stock "ask about jain options at each stop" lines
// - contradiction: any Jain line in a prompt that also asks for meat or egg
// - off-group:     any Jain line in work, money, learn, create, sports and
//                  animals categories (not "more", which still mixes travel
//                  and food; run this after the category regroup so more of
//                  those land in the right group first)
//
// scripts/jain-line-cleanup.sql mirrors these rules in SQL for the dry-run
// count. Change both together.

export type JainRule = "template" | "travel-filler" | "contradiction" | "off-group";

export type JainCleanResult = {
  body: string;
  changed: boolean;
  removed: { sentence: string; rule: JainRule }[];
  // The first sentence is stock filler (template or travel line). Left as
  // is: the prompt needs a rewrite, not a cut.
  needsRewrite: boolean;
};

const JAIN_TOPIC_RE =
  /(^|-)(jain|jainism|paryushan|paryushana|mahavir|mahavira|palitana|shikharji|samvatsari|tirthankar|tirthankara|navkar|diksha|ranakpur|dilwara|shravanabelagola|ayambil|satvik|khandagiri|girnar|pawapuri)(-|$)|^udayagiri-caves-odisha$/;

// Food ordering apps: a Jain note there is on topic whatever their group.
const FOOD_APP_RE = /(^|-)(zomato|swiggy|zepto|blinkit|instamart|bigbasket|eatsure|magicpin)(-|$)/;

// Groups where a Jain food note does not belong (prompt_categories.parent_slug).
export const OFF_TOPIC_GROUPS = new Set(["work", "money", "learn", "create", "sports-fitness", "animals"]);

const JAIN_WORD_RE = /\bjain/i;
const MEAT_RE =
  /\b(chicken|mutton|beef|pork|fish|prawns?|shrimps?|eggs?|omelettes?|meat|meats|lamb|bacon|ham|tuna|salmon|crab|lobster|squid|keema|kebabs?|gelatin|anchov(y|ies)|sardines?|turkey|duck|goat)\b/i;
const TEMPLATE_RE = /\ba jain food option\b/i;
const TRAVEL_FILLER_RE =
  /\bask (about|early about|(the|a) [a-z ]{1,30} about) jain (meal )?options\b|\bnearest jain restaurant, and save its name\b|\bkeep the jain options in mind\b/i;

// Sentences, each with its trailing punctuation and spaces.
const SENTENCE_RE = /[^.!?]+(?:[.!?]+\s*|$)/g;

export function isJainTopic(category: string): boolean {
  return JAIN_TOPIC_RE.test(category.toLowerCase());
}

export function splitSentences(body: string): string[] {
  return body.match(SENTENCE_RE) ?? [];
}

export function ruleFor(sentence: string, rest: string, group: string): JainRule | null {
  const t = sentence.trim();
  if (!JAIN_WORD_RE.test(t)) return null;
  if (TEMPLATE_RE.test(t) && t.length <= 80) return "template";
  if (TRAVEL_FILLER_RE.test(t) && t.length <= 110) return "travel-filler";
  if (MEAT_RE.test(rest)) return "contradiction";
  if (OFF_TOPIC_GROUPS.has(group)) return "off-group";
  return null;
}

export function cleanJainLines(body: string, category: string, group: string): JainCleanResult {
  const none: JainCleanResult = { body, changed: false, removed: [], needsRewrite: false };
  if (!JAIN_WORD_RE.test(body) || isJainTopic(category)) return none;
  const parts = splitSentences(body);
  if (parts.length === 0) return none;

  const removed: JainCleanResult["removed"] = [];
  let needsRewrite = false;
  const kept: string[] = [];
  parts.forEach((s, i) => {
    const rest = parts.filter((_, j) => j !== i).join(" ");
    const rule = ruleFor(s, rest, FOOD_APP_RE.test(category) ? "food" : group);
    if (!rule) {
      kept.push(s);
    } else if (i === 0) {
      if (rule === "template" || rule === "travel-filler") needsRewrite = true;
      kept.push(s);
    } else {
      removed.push({ sentence: s.trim(), rule });
    }
  });
  if (removed.length === 0) return { ...none, needsRewrite };
  const out = kept.join("").replace(/[ \t]{2,}/g, " ").trim();
  return { body: out, changed: out !== body, removed, needsRewrite };
}
