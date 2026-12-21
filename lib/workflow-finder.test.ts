import test from "node:test";
import assert from "node:assert/strict";
import { FINDER_GOALS, FINDER_TOOLS, getWorkflowRecommendation } from "./workflow-finder";
import { ALL_GUIDES, guideBySlug } from "./all-guides";
import categoryGroups from "../data/category-groups.json";

test("every goal and tool combination produces valid categories, guide, and bracketed prompt", () => {
  assert.ok(FINDER_GOALS.length >= 5);
  assert.equal(FINDER_TOOLS.length, 4);
  const liveSlugs = categoryGroups as Record<string, string>;
  const guideSlugs = new Set(ALL_GUIDES.map((g) => g.slug));

  for (const goal of FINDER_GOALS) {
    assert.ok(goal.categories.length >= 3, `${goal.id} should have at least 3 categories`);
    assert.match(goal.starterPromptText, /\[[^\]]+\]/, `${goal.id} prompt should have [bracketed] slots`);
    assert.ok(guideSlugs.has(goal.guide.slug), `${goal.id} links missing guide ${goal.guide.slug}`);
    assert.ok(guideBySlug(goal.guide.slug), `${goal.id} guide ${goal.guide.slug} is not a learn guide`);
    for (const category of goal.categories) {
      assert.ok(liveSlugs[category.slug], `${goal.id} links missing category ${category.slug}`);
    }
    for (const tool of FINDER_TOOLS) {
      const rec = getWorkflowRecommendation(goal.id, tool.id);
      assert.equal(rec.goal.id, goal.id);
      assert.equal(rec.tool.id, tool.id);
      assert.ok(rec.launchUrl.startsWith("https://"));
    }
  }
});

test("Gemini launch URL does not claim to prefill a prompt", () => {
  const gemini = FINDER_TOOLS.find((t) => t.id === "gemini");
  assert.ok(gemini);
  assert.equal(gemini.launchBaseUrl.includes("?q="), false);
  const rec = getWorkflowRecommendation("business", "gemini");
  assert.equal(rec.launchUrl, "https://gemini.google.com/app");
});

test("unknown goal falls back cleanly to the first goal", () => {
  const rec = getWorkflowRecommendation("nonexistent", "claude");
  assert.equal(rec.goal.id, FINDER_GOALS[0].id);
  assert.equal(rec.tool.id, "claude");
});
