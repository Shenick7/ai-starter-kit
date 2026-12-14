// Leftover prompt clean-up (14 Dec 2026), run after the stock-line clean-up.
//
// Pure functions, no database access. Fixes four mechanical leftovers:
// - doubled-stop: exactly two full stops in a row become one ("summary.." -> "summary.")
// - comma-stop: ",." becomes "." ("[day],." -> "[day].")
// - stop-comma: "buyer., use" becomes "buyer, use" (a word of 4+ letters, so "a.m.," is untouched)
// - so-check: a closing ", so check with a qualified professional." clause is dropped. Where a safety
//   note matters (SAFETY_GROUPS) it comes back as its own sentence: "Check with a qualified professional."
// - fragment-tail: a lower-case "check with a qualified professional" (with or without a final full stop)
//   left after a full stop at the end of a prompt is treated the same way (the tail of a cut sentence)
// - glued-risk: "<chore>, and investments carry risk and past returns never promise future returns."
//   (a chore with commas in it, which lib/stock-lines.ts glued-warning does not match). In money
//   prompts the sentence becomes the investment-risk line (once); in other groups it is cut.
//
// Never touched: the first sentence of a prompt, retired rows (the caller filters), anything else.

import { splitSentences } from "./stock-lines";

export type LeftoverRuleId = "doubled-stop" | "comma-stop" | "stop-comma" | "so-check" | "fragment-tail" | "glued-risk";

// Same groups where lib/stock-lines.ts keeps the "consult a qualified professional" line.
export const SAFETY_GROUPS: ReadonlySet<string> = new Set(["money", "health-body", "sports-fitness", "family", "work", "animals"]);
// Health categories that sit in a group outside SAFETY_GROUPS (found by listing every category the so-check rule touches).
export const SAFETY_CATEGORIES: ReadonlySet<string> = new Set(["homeopath", "home-nurse", "intuitive-eating", "south-beach-diet", "kombucha"]);
export const SAFETY_NOTE = "Check with a qualified professional.";
export const RISK_LINE = "Investments carry risk, and past returns never promise future returns.";

const GLUED_RISK_RE = /^[^.!?]*,\s*and investments carry risk and past returns never promise future returns\.$/i;
const ABBREVIATIONS = new Set(["approx", "govt", "dept", "prof", "corp"]);

export type LeftoverResult = { body: string; changed: boolean; rules: LeftoverRuleId[] };

export function fixLeftovers(original: string, group: string, category = ""): LeftoverResult {
  let body = original;
  const rules: LeftoverRuleId[] = [];
  const hit = (id: LeftoverRuleId) => {
    if (!rules.includes(id)) rules.push(id);
  };
  const safe = SAFETY_GROUPS.has(group) || SAFETY_CATEGORIES.has(category);

  // 1. exactly two full stops in a row
  const d = body.replace(/(?<![.])\.\.(?![.])/g, ".");
  if (d !== body) { hit("doubled-stop"); body = d; }

  // 2. ",." (not part of ",...")
  const c = body.replace(/,\.(?!\.)/g, ".");
  if (c !== body) { hit("comma-stop"); body = c; }

  // 3. "word., next" -> "word, next"
  const s = body.replace(/\b([A-Za-z]{4,})\.,(?= [a-z])/g, (m, w: string) => (ABBREVIATIONS.has(w.toLowerCase()) ? m : w + ","));
  if (s !== body) { hit("stop-comma"); body = s; }

  // 4. closing ", so check with a qualified professional." clause
  const so = body.match(/,\s*so check with a qualified professional\.+\s*$/);
  if (so && so.index !== undefined) {
    let prefix = body.slice(0, so.index).replace(/\s+$/, "");
    if (prefix.length >= 20) {
      if (!/[.!?]$/.test(prefix)) prefix += ".";
      body = prefix + (safe ? " " + SAFETY_NOTE : "");
      hit("so-check");
    }
  }

  // 5. lower-case tail fragment after a full stop, with or without its own final full stop
  //    (follow-up batch, 14 Dec 2026: 15,364 prompts ended ". check with a qualified professional").
  //    Only the end of the prompt is matched, so mid-text mentions stay as they are.
  const fr = body.match(/([.!?])\s+check with a qualified professional(?: before [a-z]+ (?:on )?(?:these|this) [a-z]+(?: [a-z]+){0,3})?\.?\s*$/);
  if (fr && fr.index !== undefined) {
    const prefix = body.slice(0, fr.index) + fr[1];
    if (prefix.length >= 20) {
      body = prefix + (safe ? " " + SAFETY_NOTE : "");
      hit("fragment-tail");
    }
  }

  // 6. glued investment warning behind a chore with commas
  const parts = splitSentences(body);
  if (parts.length >= 2 && parts.some((p, i) => i > 0 && GLUED_RISK_RE.test(p.trim()))) {
    let hasRisk = parts.some((p) => /investments carry risk/i.test(p) && !GLUED_RISK_RE.test(p.trim()));
    const kept: string[] = [];
    let touched = false;
    parts.forEach((p, i) => {
      if (i > 0 && GLUED_RISK_RE.test(p.trim())) {
        touched = true;
        if (group === "money" && !hasRisk) {
          kept.push(RISK_LINE + (p.match(/\s*$/)?.[0] || " "));
          hasRisk = true;
        }
      } else kept.push(p);
    });
    if (touched) {
      body = kept.join("").replace(/[ \t]{2,}/g, " ").trim();
      hit("glued-risk");
    }
  }

  body = body.trim();
  return { body, changed: body !== original.trim() && rules.length > 0, rules };
}

/** Sanity check on a rewrite; the runner skips any row that fails. */
export function rewriteProblem(before: string, after: string): string | null {
  if (!after || after.length < 40) return "too short";
  if (after.length > before.length + 60) return "grew";
  if (/(?<![.])\.\.(?![.])/.test(after) && !/(?<![.])\.\.(?![.])/.test(before)) return "new doubled stop";
  if (/,\./.test(after) && !/,\./.test(before)) return "new comma-stop";
  if (/^[a-z]/.test(after) && !/^[a-z]/.test(before)) return "starts lower case";
  if (/\s{2,}/.test(after) && !/\s{2,}/.test(before)) return "double space";
  if (/^[A-Z]/.test(before) && !/^[A-Z]/.test(after)) return "first character changed";
  if (/[.!?]$/.test(before.trim()) && !/[.!?]$/.test(after)) return "lost final stop";
  return null;
}

/** Cheap SQL pre-filter: bodies that may hold one of the leftovers above. */
export const LEFTOVER_PREFILTER_SQL =
  "(body ~ '\\.\\.' or body ~ ',\\.' or body ~ '\\.,' or body ~* 'check with a qualified professional' or body ~* ', and investments carry risk')";
