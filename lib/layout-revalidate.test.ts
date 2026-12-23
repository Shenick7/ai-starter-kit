// 23 Dec 2026: the root layout's revalidate is a ceiling for every route.
// At 300 it overrode the category pages' 3600 and multiplied ISR writes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const read = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8");
const revalidateOf = (src: string) => Number(src.match(/export const revalidate = (\d+);/)?.[1]);

test("the root layout does not cut the category pages' hourly revalidate", () => {
  const layout = revalidateOf(read("../app/layout.tsx"));
  for (const page of ["../app/prompts/[category]/page.tsx", "../app/prompts/[category]/p/[page]/page.tsx", "../app/prompts/groups/[group]/page.tsx"]) {
    assert.ok(layout >= revalidateOf(read(page)), page);
  }
});

test("the sponsor bar's data cache does not cut it either", () => {
  const db = read("./db.ts");
  const block = db.slice(db.indexOf('["active-sponsor-v1"]'), db.indexOf('["active-sponsor-v1"]') + 600);
  assert.equal(Number(block.match(/revalidate: (\d+)/)?.[1]), 3600);
  assert.match(read("../app/api/admin/sponsors/route.ts"), /revalidateTag\("sponsor"/);
});

test("pages that refresh every 5 minutes still say so themselves", () => {
  for (const page of ["../app/page.tsx", "../app/tools/page.tsx", "../app/largest-ai-prompt-library/page.tsx"]) {
    assert.equal(revalidateOf(read(page)), 300, page);
  }
});
