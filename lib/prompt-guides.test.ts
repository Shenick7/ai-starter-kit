import { test } from "node:test";
import assert from "node:assert/strict";
import { ALL_GUIDES } from "./all-guides";
import { PROMPT_GUIDES } from "./prompt-guides";

test("business prompt guides have short titles, short descriptions and unique slugs", () => {
  assert.equal(PROMPT_GUIDES.length, 10);
  const slugs = new Set<string>();
  for (const g of ALL_GUIDES) {
    assert.ok(!slugs.has(g.slug), `duplicate slug ${g.slug}`);
    slugs.add(g.slug);
  }
  for (const g of PROMPT_GUIDES) {
    assert.ok(`${g.title} | AI Starter Kit`.length <= 62, `title too long: ${g.title}`);
    assert.ok(g.description.length <= 160, `description too long: ${g.slug}`);
    assert.match(g.slug, /^[a-z0-9-]+$/);
  }
});

test("each business prompt guide has copy-ready prompts with worked examples", () => {
  for (const g of PROMPT_GUIDES) {
    const prompts = g.body.filter((b) => b.prompt);
    assert.ok(prompts.length >= 4, `${g.slug} needs at least 4 prompts`);
    assert.ok(prompts.filter((b) => b.prompt?.answer).length >= 2, `${g.slug} needs at least 2 worked examples`);
    for (const b of prompts) assert.match(b.prompt!.text, /\[[^\]]+\]/, `${g.slug}: prompt without [brackets]`);
    for (const r of g.related ?? []) {
      if (r.href.startsWith("/learn/")) assert.ok(guideExists(r.href.slice(7)), `${g.slug} links to a missing guide ${r.href}`);
    }
  }
});

function guideExists(slug: string): boolean {
  return ALL_GUIDES.some((g) => g.slug === slug);
}
