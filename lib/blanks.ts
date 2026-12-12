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
