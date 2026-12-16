// Run with: npx tsx --test lib/tool-seo.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { toolSeoTitle, toolSeoDescription, TOOL_SEO_OVERRIDES } from "./tool-seo";

test("other tool pages keep the existing title and description", () => {
  assert.equal(toolSeoTitle("otter", "Otter.ai"), "Is Otter.ai free? What it is and how to start");
  assert.equal(
    toolSeoDescription("otter", "Otter.ai", "Live transcripts."),
    "Live transcripts. How to start in 5 minutes and whether Otter.ai's free plan is enough.",
  );
});

test("Google AI Studio title carries the searched phrase 'Gemini AI Studio'", () => {
  const t = toolSeoTitle("google-ai-studio", "Google AI Studio");
  assert.match(t, /Gemini AI Studio/);
  assert.match(t, /Google AI Studio/);
  assert.ok((t + " | AI Starter Kit").length <= 65, t);
  assert.match(toolSeoDescription("google-ai-studio", "Google AI Studio", "x"), /Gemini AI Studio/);
});

test("Gemini title carries 'Gemini AI free'", () => {
  const t = toolSeoTitle("gemini", "Google Gemini");
  assert.match(t, /^Gemini AI free/);
  assert.ok((t + " | AI Starter Kit").length <= 75, t);
  assert.equal(toolSeoDescription("gemini", "Google Gemini", "Tag."), "Tag. How to start in 5 minutes and whether Google Gemini's free plan is enough.");
});

test("only the two reviewed tools are overridden", () => {
  assert.deepEqual(Object.keys(TOOL_SEO_OVERRIDES).sort(), ["gemini", "google-ai-studio"]);
});
