// Every guide served under /learn: the beginner guides (lib/guides.ts) and
// the "ChatGPT prompts for <business>" guides (lib/prompt-guides.ts).
// The homepage lists only the beginner guides.
import { GUIDES, type Guide } from "./guides";
import { PROMPT_GUIDES } from "./prompt-guides";

export const ALL_GUIDES: Guide[] = [...GUIDES, ...PROMPT_GUIDES];

export function guideBySlug(slug: string): Guide | undefined {
  return ALL_GUIDES.find((g) => g.slug === slug);
}
