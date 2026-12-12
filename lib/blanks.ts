// Fill-in blanks in a prompt, such as [your shop name] or [city].
// Pure helpers used by PromptCard so people can type their details once
// and copy or open the finished prompt. Nothing typed leaves the browser.

const BLANK = /\[([^\[\]\n]{1,60})\]/g;
export const MAX_BLANKS = 8;

/** The distinct blanks in a prompt, in the order they first appear. */
export function findBlanks(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const m of text.matchAll(BLANK)) {
    const label = m[1].trim();
    if (!label || /^\d+$/.test(label)) continue;
    const key = label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(label);
    if (out.length >= MAX_BLANKS) break;
  }
  return out;
}

/**
 * The prompt with each filled blank replaced by what was typed.
 * Blanks left empty stay as [label], so the AI still sees what is missing.
 */
export function fillBlanks(text: string, values: Record<string, string>): string {
  const byKey = new Map<string, string>();
  for (const [label, value] of Object.entries(values)) {
    const v = value.trim();
    if (v) byKey.set(label.trim().toLowerCase(), v);
  }
  if (!byKey.size) return text;
  return text.replace(BLANK, (whole, label: string) => byKey.get(label.trim().toLowerCase()) ?? whole);
}

// ---- Remembered details ----
// What a visitor types in one prompt's blanks is kept in their own browser
// (localStorage) under the blank's name, so [city] or [your offer] fills in
// on every other prompt too. Nothing is sent to the server.

export const BLANKS_KEY = "prompt-blank-values";
export const BLANKS_EVENT = "prompt-blank-values-change";
export const BLANKS_LIMIT = 60;
const VALUE_MAX = 120;

/** Reads stored details, keeping only short text values under lower-case keys. */
export function parseBlankValues(raw: string | null | undefined): Record<string, string> {
  if (!raw) return {};
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object" || Array.isArray(data)) return {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(data)) {
      if (Object.keys(out).length >= BLANKS_LIMIT) break;
      const key = k.trim().toLowerCase().slice(0, 60);
      if (!key || typeof v !== "string") continue;
      const value = v.slice(0, VALUE_MAX);
      if (value.trim()) out[key] = value;
    }
    return out;
  } catch {
    return {};
  }
}

/** The stored details with one blank set (or removed when empty). */
export function setBlankValue(values: Record<string, string>, label: string, value: string): Record<string, string> {
  const key = label.trim().toLowerCase();
  const next = { ...values };
  delete next[key];
  const v = value.slice(0, VALUE_MAX);
  if (key && v.trim()) next[key] = v;
  const keys = Object.keys(next);
  if (keys.length > BLANKS_LIMIT) for (const k of keys.slice(0, keys.length - BLANKS_LIMIT)) delete next[k];
  return next;
}
