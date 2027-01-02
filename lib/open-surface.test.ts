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
  // /api/mcp is a JSON-RPC endpoint, so it stays out of the sitemap.
  assert.equal(paths.includes("/api/mcp"), false);

  const category = readRepo("components/CategoryPrompts.tsx");
  assert.match(category, /Download All Prompts \(PDF\)/);
  assert.match(category, /\/api\/prompts\/\$\{c\.slug\}\/pdf/);
  assert.match(category, /href="\/open-source"/);

  const footer = readRepo("app/layout.tsx");
  assert.match(footer, /href="\/open-source"/);
  assert.match(footer, /One of the World&apos;s Largest Free AI Prompt Libraries/);
  assert.match(footer, /How we compare/);

  const prompts = readRepo("app/prompts/page.tsx");
  assert.match(prompts, /href="\/open-source"/);
  assert.match(prompts, /100%/);

  const llms = readRepo("app/llms.txt/route.ts");
  assert.match(llms, /\/open-source/);
  assert.match(llms, /\/api\/mcp/);
  assert.match(llms, /PROMPTS_REPO_URL/);
  assert.match(llms, /HUGGINGFACE_DATASET_URL/);
  assert.match(llms, /KAGGLE_DATASET_URL/);
  assert.doesNotMatch(llms, /still in progress/);

  const robots = readRepo("app/robots.ts");
  assert.match(robots, /\/api\/mcp/);
  assert.match(robots, /\/api\/open\//);
  // Later category pages are noindex; crawlers are kept off them.
  assert.match(robots, /"\/prompts\/\*\/p\/"/);

  const pdf = readRepo("app/api/prompts/[category]/pdf/route.ts");
  assert.match(pdf, /status: loaded\.status/);
  assert.match(pdf, /Category not found/);
  assert.match(pdf, /pdfResponseHeaders/);

  const page = readRepo("app/open-source/page.tsx");
  assert.match(page, /CC BY 4\.0/);
  assert.match(page, /\/api\/mcp/);
  assert.match(page, /href=\{PROMPTS_REPO_URL\}/);
  assert.match(page, /href=\{HUGGINGFACE_DATASET_URL\}/);
  assert.match(page, /href=\{KAGGLE_DATASET_URL\}/);
  assert.match(page, /Hugging Face/);
  assert.match(page, /Kaggle/);
  assert.doesNotMatch(page, /still in progress/);
  assert.doesNotMatch(page, /GitHub repository of the collection/);
  assert.doesNotMatch(page, /are coming/);
  assert.match(page, /search_prompts/);
  assert.match(page, /list_categories/);
  assert.match(page, /get_category_prompts/);
  assert.match(page, /get_library_stats/);
  assert.match(page, /pdfFileUrl/);
  assert.match(page, /categoriesFeedUrl/);
  assert.match(page, /mcp-remote/);

  const license = readRepo("lib/open-license.ts");
  assert.match(license, /https:\/\/github\.com\/Shenick7\/aikitstart-prompts/);
  assert.match(license, /https:\/\/huggingface\.co\/datasets\/Shenick7\/aikitstart-prompts-starter/);
  assert.match(license, /https:\/\/www\.kaggle\.com\/datasets\/shenickjain\/aikitstart-prompts-starter/);
  const metaStart = license.indexOf("export function licenseMeta()");
  const metaEnd = license.indexOf("export function categoryPageUrl");
  const meta = license.slice(metaStart, metaEnd);
  assert.doesNotMatch(meta, /PROMPTS_REPO_URL/);
  assert.doesNotMatch(meta, /HUGGINGFACE_DATASET_URL/);
  assert.doesNotMatch(meta, /KAGGLE_DATASET_URL/);
  assert.doesNotMatch(meta, /aikitstart-prompts/);
});
