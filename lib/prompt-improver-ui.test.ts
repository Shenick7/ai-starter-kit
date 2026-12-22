// Run with: npx tsx --test lib/prompt-improver-ui.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

function readRepo(path: string): string {
  return readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), "utf8");
}

test("ordinary typing and submit do not write the prompt into the address bar", () => {
  const src = readRepo("components/PromptImprover.tsx");
  assert.doesNotMatch(src, /useRouter/);
  assert.doesNotMatch(src, /router\.replace/);
  assert.doesNotMatch(src, /syncShareUrl/);
  assert.doesNotMatch(src, /history\.(replaceState|pushState)/);
  assert.match(src, /onSubmit=\{\(e\) => \{\s*e\.preventDefault\(\);\s*\}\}/);
  assert.match(src, /useSearchParams/);
  assert.match(src, /parseShareParams\(searchParams\)/);
});

test("share URL is built only from the explicit copy-share action", () => {
  const src = readRepo("components/PromptImprover.tsx");
  assert.match(src, /Copy shareable link/);
  assert.match(src, /async function copyShareLink\(\)/);
  assert.match(src, /await copy\("share", shareUrl\(\)\)/);
  assert.match(src, /onClick=\{\(\) => void copyShareLink\(\)\}/);
  assert.equal([...src.matchAll(/(?<!function )shareUrl\(\)/g)].length, 1);
  assert.doesNotMatch(src, /onSubmit=\{\(e\) => \{[\s\S]*shareUrl/);
});

test("clipboard failure after share shows a selectable URL instead of the address bar", () => {
  const src = readRepo("components/PromptImprover.tsx");
  assert.doesNotMatch(src, /copy it from the address bar/);
  assert.match(src, /copyFailed === "share" && manualShareUrl/);
  assert.match(src, /aria-label="Shareable link"/);
  assert.match(src, /readOnly/);
  assert.match(src, /Select the share URL below and copy it yourself/);
  assert.match(src, /setManualShareUrl\(text\)/);
});

test("share and external-AI notes warn that prompt text leaves the page", () => {
  const src = readRepo("components/PromptImprover.tsx");
  assert.match(src, /A share link contains your prompt text/);
  assert.match(src, /Opening ChatGPT, Claude, Perplexity, Grok, or Gemini sends the prompt to that provider/);
});

test("first-party pageviews record the path only, so a prompt query is not stored", () => {
  const src = readRepo("components/Pageview.tsx");
  assert.match(src, /JSON\.stringify\(\{ path, ref:/);
  assert.doesNotMatch(src, /searchParams|location\.search|location\.href/);
});
