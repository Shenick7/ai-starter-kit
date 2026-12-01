// Category names and blurbs for the public site. Generated from lib/prompts.ts
// by scripts/export-public-prompts.ts (runs before dev and build). This file
// does not import prompt text, so it is safe for Client Components.
// Do not hand-edit the list here. Add a category in lib/prompts.ts. See UPLOADING.md.

import raw from "../data/prompt-categories.json";
import type { PromptCategory } from "./prompt-types";

export const FREE_PROMPTS_PER_CATEGORY = raw.freePerCategory;
export const PROMPT_CATEGORIES = raw.categories as PromptCategory[];

export function getPromptCategory(slug: string): PromptCategory | undefined {
  return PROMPT_CATEGORIES.find((c) => c.slug === slug);
}
