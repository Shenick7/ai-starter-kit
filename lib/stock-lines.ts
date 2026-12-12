// Off-topic stock lines (prompt quality cleanup, Dec 2026).
//
// Template batches glued the same few sentences onto hundreds of thousands
// of prompts: "Consult a qualified professional and check the current
// rules." in rabbit-farming and veneer prompts, shop chores ("Keep the bills
// filed, and match them weekly.") in study prompts, an investment warning
// tacked onto "Smile at every visitor, and ...". A sample of live prompts on
// 12 Dec 2026 found such lines in about 7 of every 100.
//
// This module decides, sentence by sentence, which stock lines to drop. It
// is pure: no database access. Each rule names the groups
// (prompt_categories.parent_slug) where its line is on topic and stays.
//
// What it never touches:
// - the first sentence of a prompt (that is the ask itself; a prompt that
//   opens with a stock line is reported for a rewrite, never cut)
// - any sentence that is not an exact stock line below
// - general instructions that fit anywhere ("End with one clear next step
//   I can take today.")

export type StockRuleId =
  | "consult-professional"
  | "fragment"
  | "medical-note"
  | "legal-note"
  | "money-note"
  | "seek-help-note"
  | "investment-risk"
  | "glued-warning"
  | "shop-chore"
  | "travel-tip";

type StockRule = { id: StockRuleId; re: RegExp; keepIn: ReadonlySet<string> };

const set = (...g: string[]) => new Set(g);
const NOWHERE = set();

const RULES: StockRule[] = [
  { id: "consult-professional", re: /^consult a qualified (professional|doctor) and check the (current|local) rules\.$/i, keepIn: set("money") },
  // Starts in lower case: the tail of a cut sentence, kept nowhere.
  { id: "fragment", re: /^check with a qualified professional\.$/, keepIn: NOWHERE },
  { id: "medical-note", re: /^(note: )?(this is )?general information only,? not medical advice\.$/i, keepIn: set("health-body", "sports-fitness") },
  { id: "legal-note", re: /^note: (this is )?general information only,? not legal (or financial )?advice(;[^.]*)?\.$/i, keepIn: set("money", "work", "life", "family") },
  { id: "money-note", re: /^note: (this is )?general information only,? not (financial|tax) advice(;[^.]*)?\.$/i, keepIn: set("money") },
  { id: "seek-help-note", re: /^note: (this is )?general information only; (please )?seek professional help when needed\.$/i, keepIn: set("health-body", "life", "family") },
  { id: "investment-risk", re: /^investments carry risk and past returns never promise future returns\.$/i, keepIn: set("money") },
  // A chore glued to a warning or a licence or tax rule: "Smile at every
  // visitor, and investments carry risk ...", "Pin the copy on the wall, and
  // check the local trade licence rules." Read as nonsense in any group
  // except business ones for the licence and GST lines.
  { id: "glued-warning", re: /^[^,.]{3,60}, and investments carry risk and past returns never promise future returns\.$/i, keepIn: NOWHERE },
  { id: "shop-chore", re: /^([^,.]{3,60}, and check the (local trade licence rules|current gst rules for your turnover)|keep it neat, and open on time|keep the bills (filed, and match them weekly|in one file, and match them with the book each week)|write the sales down, and check the totals|write the day sales in your book, and check the totals before you close|serve slowly, and answer in plain words|count the stock(, and note the low items| each evening, and write the low items in your book))\.$/i, keepIn: set("work", "money", "food") },
  { id: "travel-tip", re: /^(take photos early, and keep your bag close in crowds|keep the day flexible, and swap any stop that feels tiring|ask the staff about the quietest time, and plan around it|leave early, and check the last bus time before you go|check the weather first, and pack a light jacket for the day|keep your phone charged, and save your hotel address in your notes|check the hours before you go, and keep a paper copy with you)\.$/i, keepIn: set("travel-trips", "faith", "food") },
];

export type StockCleanResult = {
  body: string;
  changed: boolean;
  removed: { sentence: string; rule: StockRuleId }[];
  // The first sentence is a stock line. Left as is: the prompt needs a
  // rewrite, not a cut.
  needsRewrite: boolean;
};

// Sentences, each with its trailing punctuation and spaces (same split as
// lib/jain-line.ts).
const SENTENCE_RE = /[^.!?]+(?:[.!?]+\s*|$)/g;

export function splitSentences(body: string): string[] {
  return body.match(SENTENCE_RE) ?? [];
}

/** The stock rule a sentence matches, or null. Group decides nothing here. */
export function stockRule(sentence: string): StockRule | null {
  const t = sentence.trim();
  if (t.length > 140) return null;
  return RULES.find((r) => r.re.test(t)) ?? null;
}

export function cleanStockLines(body: string, group: string): StockCleanResult {
  const none: StockCleanResult = { body, changed: false, removed: [], needsRewrite: false };
  const parts = splitSentences(body);
  if (parts.length < 2) {
    return parts.length === 1 && stockRule(parts[0]) ? { ...none, needsRewrite: true } : none;
  }
  const removed: StockCleanResult["removed"] = [];
  const kept: string[] = [];
  let needsRewrite = false;
  parts.forEach((s, i) => {
    const rule = stockRule(s);
    if (!rule || rule.keepIn.has(group)) {
      kept.push(s);
    } else if (i === 0) {
      needsRewrite = true;
      kept.push(s);
    } else {
      removed.push({ sentence: s.trim(), rule: rule.id });
    }
  });
  if (removed.length === 0) return { ...none, needsRewrite };
  const out = kept.join("").replace(/[ \t]{2,}/g, " ").trim();
  return { body: out, changed: out !== body.trim(), removed, needsRewrite };
}

/** A cheap SQL pre-filter: bodies that may hold a stock line. */
export const STOCK_PREFILTER_SQL =
  "(body ~* 'qualified (professional|doctor)|general information only|investments carry risk|trade licence rules|gst rules for your turnover|keep it neat, and open on time|keep the bills|write the (day )?sales|serve slowly, and answer|count the stock|take photos early|keep the day flexible|quietest time, and plan|last bus time|pack a light jacket|save your hotel address|keep a paper copy with you')";
