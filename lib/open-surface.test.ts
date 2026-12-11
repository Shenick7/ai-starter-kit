import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { STATIC_SITEMAP_PATHS } from "./sitemap-paths";

function readRepo(path: string): string {
  return readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), "utf8");
}

test("open data is linked from the library, footer, sitemap, and llms.txt", () => {
  const paths: readonly string[] = STATIC_SITEMAP_PATHS;
  assert.equal(paths.includes("/open-source"), true);
  assert.equal(paths.includes("/api/mcp"), true);

  const category = readRepo("components/CategoryPrompts.tsx");
  assert.match(category, /Download All Prompts \(PDF\)/);
  assert.match(category, /\/api\/prompts\/\$\{c\.slug\}\/pdf/);
  assert.match(category, /href="\/open-source"/);

  const footer = readRepo("app/layout.tsx");
  assert.match(footer, /href="\/open-source"/);
  assert.match(footer, /World's Largest AI Prompt Collection/);

  const prompts = readRepo("app/prompts/page.tsx");
  assert.match(prompts, /href="\/open-source"/);
  assert.match(prompts, /100%/);

  const llms = readRepo("app/llms.txt/route.ts");
  assert.match(llms, /\/open-source/);
  assert.match(llms, /\/api\/mcp/);

  const robots = readRepo("app/robots.ts");
  assert.match(robots, /\/api\/mcp/);
  assert.match(robots, /\/api\/open\//);

  const pdf = readRepo("app/api/prompts/[category]/pdf/route.ts");
  assert.match(pdf, /status: loaded\.status/);
  assert.match(pdf, /Category not found/);
  assert.match(pdf, /pdfResponseHeaders/);

  const page = readRepo("app/open-source/page.tsx");
  assert.match(page, /CC BY 4\.0/);
  assert.match(page, /\/api\/mcp/);
  assert.match(page, /Hugging Face/);
  assert.match(page, /search_prompts/);
  assert.match(page, /list_categories/);
  assert.match(page, /get_category_prompts/);
  assert.match(page, /get_library_stats/);
});
