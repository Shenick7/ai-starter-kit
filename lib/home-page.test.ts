import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

function readRepo(path: string): string {
  return readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), "utf8");
}

test("homepage states the claim once in the hero and keeps the routes crawlable", () => {
  const page = readRepo("app/page.tsx");
  const layout = readRepo("app/layout.tsx");
  const nav = readRepo("components/MainNav.tsx");
  const css = readRepo("app/globals.css");
  const config = readRepo("next.config.ts");

  assert.equal(existsSync(fileURLToPath(new URL("../components/HomeTopBadge.tsx", import.meta.url))), false);
  assert.doesNotMatch(layout, /HomeTopBadge|topbadge/);
  assert.doesNotMatch(page, /HomeTopBadge|topbadge|See the live numbers|See the live counts/);
  assert.match(layout, /SponsorBar/);
  assert.match(layout, /One of the World&apos;s Largest Free AI Prompt Libraries/);
  assert.doesNotMatch(layout, /Largest AI Prompt Collection|largest in the world/i);
  assert.match(layout, /href="\/open-source"/);

  assert.match(page, /By our count · 100% Free/);
  assert.match(page, /<h1>One of the World&apos;s Largest Free AI Prompt Libraries<\/h1>/);
  assert.doesNotMatch(page, /Largest AI Prompt Collection|largest in the world/i);
  assert.equal(page.split("Largest Free AI Prompt Libraries").length - 1, 1);
  assert.match(page, /homeHeroSubline\(counts, liveCategories\)/);
  assert.match(page, /href="\/largest-ai-prompt-library"/);
  assert.match(page, /Open Source, API & MCP/);
  assert.match(page, /href="\/open-source"/);
  assert.match(page, /action="\/prompts\/search"/);
  assert.match(page, /FREE_TOOLS\.map/);
  assert.match(page, /href="\/prompts"/);
  assert.match(page, /href="\/tools"/);
  assert.match(page, /href="\/learn"/);
  assert.match(page, /href="\/submit"/);
  assert.match(page, /href="\/advertise"/);
  assert.match(page, /href="\/contact"/);
  assert.match(page, /href="\/api\/open\/categories"/);
  assert.match(page, /href="\/api\/mcp"/);

  // The menu keeps to what a visitor uses; open source and advertising live in the footer.
  assert.match(nav, /href="\/prompts\/search"/);
  assert.match(nav, /href="\/free-tools"/);
  assert.match(layout, /href="\/sponsor"/);
  assert.match(layout, /FREE_TOOLS\.map/);
  // Phones keep the hero left-aligned; wide screens centre it so the page isn't one-sided.
  assert.match(css, /^\.hero\{[^}]*text-align:left/m);
  assert.match(css, /@media\(min-width:701px\)\{[^@]*\.hero\{text-align:center\}/);
  assert.match(css, /\.prose,\.col\{margin-left:auto;margin-right:auto\}/);
  assert.match(config, /source: "\/advertise", destination: "\/sponsor"/);
});

test("homepage search placeholder fits on a phone and the Monday signup stacks", () => {
  const page = readRepo("app/page.tsx");
  const search = readRepo("components/HomeSearchInput.tsx");
  const css = readRepo("app/globals.css");
  const forms = readRepo("components/Forms.tsx");
  assert.match(page, /<HomeSearchInput \/>/);
  assert.match(page, /action="\/prompts\/search"/);
  assert.match(search, /Search prompts…/);
  assert.match(search, /Search prompts, e\.g\. “email to my boss” or “Diwali poster”/);
  assert.match(search, /max-width: 700px/);
  assert.match(forms, /signup-labeled/);
  assert.doesNotMatch(css, /\.signup-email\{flex:1 1 0\}/);
  assert.match(css, /\.signup-email\{flex:1 1 100%;width:100%\}/);
  assert.match(css, /\.signup-labeled \.turnstile-slot\{flex:1 1 100%;max-width:100%\}/);
  assert.match(css, /\.signup-labeled \.btn\{flex:1 1 100%;width:100%\}/);
});

test("every free tool links to a page that exists", () => {
  const src = readRepo("lib/free-tools.ts");
  const hrefs = [...src.matchAll(/href: "([^"]+)"/g)].map((m) => m[1]);
  assert.ok(hrefs.length >= 6);
  for (const href of hrefs) {
    assert.ok(existsSync(fileURLToPath(new URL(`../app${href}/page.tsx`, import.meta.url))), href);
  }
});
