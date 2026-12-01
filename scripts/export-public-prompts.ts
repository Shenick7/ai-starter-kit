// Rebuilds the small JSON the website actually ships.
// Run automatically before `next dev` and `next build`. Safe to re-run.

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { loadAllSourcePrompts, readRegisteredCategories, sortKeyOf } from "./source-catalog";

async function main() {
  const { categories, freePerCategory } = readRegisteredCategories();
  const registered = new Set(categories.map((c) => c.slug));
  const prompts = await loadAllSourcePrompts();
  const previewTitles: Record<string, string[]> = {};
  for (const category of categories) previewTitles[category.slug] = [];

  const free = [];
  let totalCount = 0;
  for (const prompt of prompts) {
    if (!registered.has(prompt.category)) continue;
    totalCount++;
    const sort = sortKeyOf(prompt.id);
    if (sort > freePerCategory && previewTitles[prompt.category].length < 5) {
      previewTitles[prompt.category].push(prompt.title);
    }
    if (sort > 0 && sort <= freePerCategory) {
      free.push({
        id: prompt.id,
        title: prompt.title,
        category: prompt.category,
        text: prompt.text,
        ...(prompt.useCase ? { useCase: prompt.useCase } : {}),
      });
    }
  }

  const dataDir = path.join(process.cwd(), "data");
  await mkdir(dataDir, { recursive: true });
  const catalog = { freePerCategory, categories };
  const pub = { totalCount, freeCount: free.length, previewTitles, free };
  await writeFile(path.join(dataDir, "prompt-categories.json"), JSON.stringify(catalog));
  const json = JSON.stringify(pub);
  await writeFile(path.join(dataDir, "prompts-public.json"), json);
  console.log(`catalog categories=${categories.length} total=${totalCount} free=${free.length} publicBytes=${Buffer.byteLength(json)}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
