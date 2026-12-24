// The root layout's revalidate is a ceiling for every route. A data cache
// entry on the layout (the sponsor bar) lowers that ceiling the same way.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const read = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8");
const revalidateOf = (src: string) => Number(src.match(/export const revalidate = (\d+);/)?.[1]);

test("the root layout does not cut category or detail page revalidate", () => {
  const layout = revalidateOf(read("../app/layout.tsx"));
  assert.equal(layout, 604800);
  for (const page of [
    "../app/prompts/[category]/page.tsx",
    "../app/prompts/[category]/p/[page]/page.tsx",
    "../app/prompts/groups/[group]/page.tsx",
    "../app/tools/[slug]/page.tsx",
    "../app/collections/[slug]/page.tsx",
    "../app/compare/[slug]/page.tsx",
  ]) {
    assert.ok(layout >= revalidateOf(read(page)), page);
  }
});

test("the sponsor bar's data cache does not cut it either", () => {
  const db = read("./db.ts");
  const block = db.slice(db.indexOf('["active-sponsor-v1"]'), db.indexOf('["active-sponsor-v1"]') + 600);
  assert.equal(Number(block.match(/revalidate: (\d+)/)?.[1]), 604800);
  assert.match(read("../app/api/admin/sponsors/route.ts"), /revalidateTag\("sponsor"/);
});

test("home, tools, and live-count pages cache for a day", () => {
  for (const page of ["../app/page.tsx", "../app/tools/page.tsx", "../app/largest-ai-prompt-library/page.tsx", "../app/prompts/[category]/page.tsx"]) {
    assert.equal(revalidateOf(read(page)), 86400, page);
  }
});

test("tool, collection, and comparison detail pages cache for 7 days", () => {
  for (const page of ["../app/tools/[slug]/page.tsx", "../app/collections/[slug]/page.tsx", "../app/compare/[slug]/page.tsx"]) {
    assert.equal(revalidateOf(read(page)), 604800, page);
  }
});

test("the public sponsor page is ISR, not force-dynamic", () => {
  const src = read("../app/sponsor/page.tsx");
  assert.equal(revalidateOf(src), 86400);
  assert.doesNotMatch(src, /force-dynamic/);
});

test("sitemaps and llms.txt tell the CDN to cache for a day", () => {
  for (const file of ["../app/sitemap.xml/route.ts", "../app/sitemaps/[id]/route.ts", "../app/llms.txt/route.ts"]) {
    assert.match(read(file), /s-maxage=86400, stale-while-revalidate=604800/);
  }
});
