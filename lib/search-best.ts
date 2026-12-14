// "Best matches" for the prompt search page: hand-written guides and
// prompts from hand-written categories, shown above the full database
// results. Runs in memory over code-bundled content, so it adds no
// database load. Pure functions; the page passes the lists in.
import type { Guide } from "./guides";
import type { Prompt } from "./prompt-types";

const STOP = new Set(["a", "an", "and", "the", "to", "of", "in", "for", "my", "me", "on", "with", "or", "is", "it", "at", "by", "ai", "prompt", "prompts", "chatgpt"]);

/**
 * True when a category name, blurb or slug contains the whole query.
 * Hyphens in the slug count as spaces, so "festival offer post" matches
 * festival-offer-post.
 */
export function categoryQueryMatch(query: string, parts: { name: string; slug: string; blurb: string }): boolean {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return false;
  const slug = parts.slug.toLowerCase();
  return parts.name.toLowerCase().includes(q)
    || parts.blurb.toLowerCase().includes(q)
    || slug.includes(q)
    || slug.replace(/-/g, " ").includes(q);
}

/** Lowercased search words of 2+ letters, without filler words. */
export function searchWords(query: string): string[] {
  const words = query
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length >= 2 && !STOP.has(w));
  return [...new Set(words)].slice(0, 8);
}

function escape(w: string): string {
  return w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// A word matches at the start of a word in the text, so "bike" finds
// "bikes" and "two-wheeler" finds "two wheeler" parts, but "art" does
// not find "start".
function matcher(word: string): RegExp {
  return new RegExp(`(^|[^\\p{L}\\p{N}])${escape(word)}`, "u");
}

function allMatch(text: string, res: RegExp[]): boolean {
  return res.every((re) => re.test(text));
}

function countMatches(text: string, res: RegExp[]): number {
  return res.filter((re) => re.test(text)).length;
}

function guideText(g: Guide): string {
  const promptTitles = g.body.map((b) => b.prompt?.title || "").join(" ");
  return `${g.title} ${g.description} ${g.slug.replace(/-/g, " ")} ${promptTitles}`.toLowerCase();
}

/** Guides whose title, summary or prompt titles hold every search word. Title hits first. */
export function bestGuides(query: string, guides: readonly Guide[], limit = 3): Guide[] {
  const res = searchWords(query).map(matcher);
  if (res.length === 0) return [];
  return guides
    .map((g, i) => ({ g, i, text: guideText(g) }))
    .filter((x) => allMatch(x.text, res))
    .map((x) => ({ ...x, score: countMatches(x.g.title.toLowerCase(), res) }))
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .slice(0, limit)
    .map((x) => x.g);
}

/**
 * Prompts from hand-written categories whose title and text hold every
 * search word (or whose category name holds the rest). Prompts with more
 * words in the title come first.
 */
export function bestPrompts(
  query: string,
  prompts: readonly Prompt[],
  categoryLabel: (slug: string) => string | undefined,
  limit = 6,
): Prompt[] {
  const res = searchWords(query).map(matcher);
  if (res.length === 0) return [];
  const out: { p: Prompt; i: number; score: number }[] = [];
  prompts.forEach((p, i) => {
    const text = `${p.title} ${p.text} ${categoryLabel(p.category) || ""}`.toLowerCase();
    if (!allMatch(text, res)) return;
    out.push({ p, i, score: countMatches(p.title.toLowerCase(), res) });
  });
  return out
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .slice(0, limit)
    .map((x) => x.p);
}
