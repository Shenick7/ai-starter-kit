// Writes data/prompts-public.json: counts, paid preview titles, and the free
// prompts only. The website uses this file when Postgres has no prompt rows.
// Run after changing the source library: npm run prompts:export

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { PROMPT_CATEGORIES, FREE_PROMPTS_PER_CATEGORY } from "../lib/prompt-categories";
import { PROMPTS, sortKeyOf } from "./prompts-seed";

async function main() {
  const previewTitles: Record<string, string[]> = {};
  for (const category of PROMPT_CATEGORIES) {
    previewTitles[category.slug] = PROMPTS
      .filter((p) => p.category === category.slug && sortKeyOf(p.id) > FREE_PROMPTS_PER_CATEGORY)
      .slice(0, 5)
      .map((p) => p.title);
  }

  const free = PROMPTS
    .filter((p) => {
      const n = sortKeyOf(p.id);
      return n > 0 && n <= FREE_PROMPTS_PER_CATEGORY;
    })
    .map((p) => ({
      id: p.id,
      title: p.title,
      category: p.category,
      text: p.text,
      ...(p.useCase ? { useCase: p.useCase } : {}),
    }));

  const file = {
    totalCount: PROMPTS.length,
    freeCount: free.length,
    previewTitles,
    free,
  };

  const out = path.join(process.cwd(), "data", "prompts-public.json");
  await mkdir(path.dirname(out), { recursive: true });
  const json = JSON.stringify(file);
  await writeFile(out, json);
  console.log(`wrote ${out} total=${file.totalCount} free=${file.freeCount} bytes=${Buffer.byteLength(json)}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
