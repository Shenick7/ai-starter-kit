// Safe for Server and Client Components. Prompt text is not in this module.
// Pages read one page of prompts from Postgres (lib/prompt-store.ts). Until
// that table has rows, they use the free-prompt fallback in
// data/prompts-public.json. The full source library is only loaded by
// scripts/prompts-seed.ts, for the bulk import.

export type { Prompt, PromptCategory } from "./prompt-types";
export { PROMPT_CATEGORIES, getPromptCategory, FREE_PROMPTS_PER_CATEGORY } from "./prompt-categories";
