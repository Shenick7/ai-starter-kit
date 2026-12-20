import test from "node:test";
import assert from "node:assert/strict";
import { FINDER_GOALS, FINDER_TOOLS, getWorkflowRecommendation } from "./workflow-finder";

test("every goal and tool combination produces valid categories, guide, and bracketed prompt", () => {
  assert.ok(FINDER_GOALS.length >= 5);
  assert.equal(FINDER_TOOLS.length, 4);

  for (const goal of FINDER_GOALS) {
    assert.ok(goal.categories.length >= 3, `${goal.id} should have at least 3 categories`);
    assert.match(goal.starterPromptText, /\[[^\]]+\]/, `${goal.id} prompt should have [bracketed] slots`);
    assert.ok(goal.guide.slug.length > 0);
    for (const tool of FINDER_TOOLS) {
      const rec = getWorkflowRecommendation(goal.id, tool.id);
      assert.equal(rec.goal.id, goal.id);
      assert.equal(rec.tool.id, tool.id);
      assert.ok(rec.launchUrl.startsWith("https://"));
    }
  }
});

test("unknown goal falls back cleanly to the first goal", () => {
  const rec = getWorkflowRecommendation("nonexistent", "claude");
  assert.equal(rec.goal.id, FINDER_GOALS[0].id);
  assert.equal(rec.tool.id, "claude");
});
