import { test } from "node:test";
import assert from "node:assert/strict";
import { CATEGORY_GUIDES, guidesForCategory } from "./category-guides";
import { ALL_GUIDES, guideBySlug } from "./all-guides";
import { PROMPT_CATEGORIES } from "./prompt-categories";

test("every linked category is a hand-written category and every guide exists", () => {
  const cats = new Set(PROMPT_CATEGORIES.map((c) => c.slug));
  for (const [cat, guides] of Object.entries(CATEGORY_GUIDES)) {
    assert.ok(cats.has(cat), `${cat} is not a hand-written category`);
    assert.ok(guides.length >= 1 && guides.length <= 3, `${cat} should link 1 to 3 guides`);
    assert.equal(new Set(guides).size, guides.length, `${cat} repeats a guide`);
    for (const g of guides) assert.ok(guideBySlug(g), `${cat} links to a missing guide ${g}`);
  }
});

test("guidesForCategory returns guides in order and nothing for other slugs", () => {
  assert.deepEqual(guidesForCategory("legal").map((g) => g.slug), ["chatgpt-prompts-for-lawyers", "how-to-check-if-ai-information-is-true"]);
  assert.deepEqual(guidesForCategory("not-a-category"), []);
});

test("every new prompt guide gets at least one link from a category page", () => {
  const linked = new Set(Object.values(CATEGORY_GUIDES).flat());
  for (const slug of ["chatgpt-prompts-for-excel-formulas", "chatgpt-prompts-for-lawyers", "chatgpt-prompts-for-lesson-plans", "chatgpt-prompts-for-youtubers"]) {
    assert.ok(linked.has(slug), `${slug} has no category link`);
  }
});

test("every learn guide appears in at least one indexable category", () => {
  assert.equal(ALL_GUIDES.length, 51);
  const linked = new Set(Object.values(CATEGORY_GUIDES).flat());
  const missing = ALL_GUIDES.map((g) => g.slug).filter((slug) => !linked.has(slug));
  assert.deepEqual(missing, []);
});
