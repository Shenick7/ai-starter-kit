// Extra on-page content for the priority categories (lib/priority-categories.ts).
//
// Everything here is computed from the category's own free prompts: their
// titles, their [bracketed] fill-in slots and their length. Nothing is
// invented and no number is hard-coded. A section is left out when the data
// does not support it, so a page never gets filler.
import type { Prompt } from "./prompt-types";

export type Faq = { q: string; a: string };

export type BestPrompt = { prompt: Prompt; why: string };

export type PriorityInput = {
  name: string;
  groupName: string | null;
  blurb: string;
  promptCount: number;
  freeCount: number;
  prompts: Prompt[];
};

export type PriorityContent = {
  intro: string[];
  audience: string | null;
  best: BestPrompt[];
  faqs: Faq[];
};

const SLOT = /\[([^\[\]\n]{2,40})\]/g;
const STOP = new Set(["a", "an", "the", "of", "for", "to", "in", "on", "and", "or", "with", "my", "me", "your", "is", "at", "how", "what", "from", "as", "by", "this", "that"]);

export function slotsOf(text: string): string[] {
  return Array.from(text.matchAll(SLOT), (m) => m[1].trim());
}

function words(text: string): string[] {
  return text.toLowerCase().replace(/[^a-z0-9\u0900-\u097f' -]+/g, " ").split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w));
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const w of a) if (b.has(w)) inter++;
  return inter / (a.size + b.size - inter);
}

export function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/** Most common distinct [slots] across the prompts, most common first. */
export function topSlots(prompts: Prompt[], n: number): string[] {
  const counts = new Map<string, { label: string; n: number }>();
  for (const p of prompts) {
    for (const s of new Set(slotsOf(p.text))) {
      const key = s.toLowerCase();
      const cur = counts.get(key);
      if (cur) cur.n++;
      else counts.set(key, { label: s, n: 1 });
    }
  }
  return [...counts.values()].sort((a, b) => b.n - a.n || a.label.localeCompare(b.label)).slice(0, n).map((c) => c.label);
}

function clip(text: string, max: number): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 20)).replace(/[,;:\s]+$/, "")}…`;
}

function lengthScore(len: number): number {
  if (len >= 160 && len <= 480) return 1;
  if (len < 160) return Math.max(0, len / 160);
  return Math.max(0, 1 - (len - 480) / 600);
}

/**
 * Five prompts to feature: a usable length, fill-in slots, and as unlike each
 * other as the data allows. Deterministic for a given prompt list.
 */
export function pickBest(prompts: Prompt[], n = 5): BestPrompt[] {
  const sets = prompts.map((p) => new Set(words(`${p.title} ${p.text}`)));
  const titleSets = prompts.map((p) => new Set(words(p.title)));
  const base = prompts.map((p, i) => {
    let maxSim = 0;
    for (let j = 0; j < prompts.length; j++) if (j !== i) maxSim = Math.max(maxSim, jaccard(sets[i], sets[j]));
    const slots = Math.min(new Set(slotsOf(p.text)).size, 2) / 2;
    return lengthScore(p.text.length) * 0.5 + slots * 0.25 + (1 - maxSim) * 0.25;
  });
  const chosen: number[] = [];
  const order = prompts.map((_, i) => i).sort((a, b) => base[b] - base[a] || a - b);
  for (const i of order) {
    if (chosen.length >= n) break;
    if (chosen.some((j) => jaccard(titleSets[i], titleSets[j]) > 0.5 || jaccard(sets[i], sets[j]) > 0.6)) continue;
    chosen.push(i);
  }
  for (const i of order) {
    if (chosen.length >= n) break;
    if (!chosen.includes(i)) chosen.push(i);
  }
  return chosen.slice(0, n).map((i) => {
    const p = prompts[i];
    const slots = [...new Set(slotsOf(p.text))];
    const fill = slots.length ? `fill in ${slots.slice(0, 2).map((s) => `[${s}]`).join(" and ")}` : "paste it as it is";
    return { prompt: p, why: `${wordCount(p.text)} words; ${fill}.` };
  });
}

function joinList(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

// Everyday roles a prompt can be written for. A role counts only when at
// least MIN_ROLE_PROMPTS of the free prompts name it, so one stray word never
// becomes a claim about the whole category.
const ROLES = [
  "student", "teacher", "parent", "beginner", "freelancer", "founder", "shop owner", "small business owner", "business owner", "job seeker",
  "fresher", "retiree", "senior", "farmer", "homemaker", "traveller", "traveler", "volunteer", "designer", "developer",
  "engineer", "writer", "blogger", "creator", "caregiver", "learner", "coach", "runner", "cook", "gardener",
  "newlywed", "couple", "family", "entrepreneur", "artist", "musician",
] as const;
const MIN_ROLE_PROMPTS = 3;

/** Roles that at least MIN_ROLE_PROMPTS of the prompts name, most common first. */
export function rolesOf(prompts: Prompt[], n = 3): string[] {
  const counts = new Map<string, number>();
  for (const p of prompts) {
    const text = `${p.title} ${p.text}`.toLowerCase();
    for (const role of ROLES) {
      if (new RegExp(`\\b${role}s?\\b`).test(text)) counts.set(role, (counts.get(role) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .filter(([, c]) => c >= MIN_ROLE_PROMPTS)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, n)
    .map(([role]) => role);
}

function withArticle(role: string): string {
  return `${/^[aeiou]/.test(role) ? "an" : "a"} ${role}`;
}

/** "name" in running text: keep acronyms and proper nouns, lowercase plain words. */
export function nameInText(name: string): string {
  return (name.match(/[A-Z]/g) ?? []).length >= 2 ? name : name.toLowerCase();
}

function formatCount(n: number): string {
  return String(Math.trunc(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function buildPriorityContent(input: PriorityInput): PriorityContent | null {
  const prompts = input.prompts.filter((p) => p.title && p.text);
  if (prompts.length < 10) return null;
  const lower = nameInText(input.name);
  const slotCount = prompts.filter((p) => slotsOf(p.text).length > 0).length;
  const slots = topSlots(prompts, 3);
  const best = pickBest(prompts, 5);
  const sampleTitles = best.slice(0, 3).map((b) => `“${b.prompt.title}”`);

  const intro: string[] = [];
  const lead = input.blurb ? `${input.blurb.replace(/\s+$/, "")}${/[.!?]$/.test(input.blurb.trim()) ? "" : "."} ` : "";
  intro.push(`${lead}The ${prompts.length} free ${lower} prompts on this page include ${joinList(sampleTitles)}. Each one is plain text you can paste into ChatGPT, Claude or Gemini.`);
  if (slotCount > 0) {
    const eg = slots.length ? ` The slots people fill in most here are ${joinList(slots.map((s) => `[${s}]`))}.` : "";
    intro.push(`${slotCount} of the ${prompts.length} have [bracketed] slots for your own details.${eg}`);
  }

  const roles = rolesOf(prompts);
  const audience = roles.length > 0
    ? `Who this is for: ${roles.length === 1 ? "the role these prompts speak to most often is" : "the roles these prompts speak to most often are"} ${joinList(roles.map(withArticle))}. If that is you, start with the five below.`
    : null;

  const faqs: Faq[] = [];
  const topics = best.map((b) => `“${b.prompt.title}”`);
  faqs.push({ q: `What can I do with these ${lower} prompts?`, a: `The free set covers ${joinList(topics)}, and ${Math.max(prompts.length - topics.length, 0)} more. Open the full list on this page to copy any of them.` });
  faqs.push({
    q: `How do I use these ${lower} prompts?`,
    a: slotCount > 0
      ? `Click Copy, paste the prompt into ChatGPT, Claude or Gemini, and replace the [bracketed] parts${slots.length ? ` (for example ${joinList(slots.map((s) => `[${s}]`))})` : ""} with your own details.`
      : "Click Copy and paste the prompt into ChatGPT, Claude or Gemini. These prompts are written to work as they are; add your own details in a follow-up message.",
  });
  faqs.push({ q: `How many ${lower} prompts are free?`, a: `${prompts.length} are free on this page. The category has ${formatCount(input.promptCount)} prompts in total; the rest come in a 1,000-prompt pack for ₹999.` });
  for (const b of best.slice(0, 2)) {
    faqs.push({ q: `Can I use AI for “${b.prompt.title}”?`, a: `Yes. Paste this prompt into any AI chat and adjust it: ${clip(b.prompt.text, 260)}` });
  }
  return { intro, audience, best, faqs };
}
