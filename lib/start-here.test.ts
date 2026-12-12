import { test } from "node:test";
import assert from "node:assert/strict";
import { START_PROMPT_COUNT, START_SECTIONS, resolveStartSections } from "./start-here";

test("Start here lists exactly 50 prompts, each found in its guide and none twice", () => {
  assert.equal(START_PROMPT_COUNT, 50);
  const sections = resolveStartSections();
  const all = sections.flatMap((s) => s.prompts);
  assert.equal(all.length, 50);
  assert.equal(new Set(all.map((p) => p.text)).size, 50, "a prompt is listed twice");
  assert.equal(new Set(all.map((p) => p.id)).size, 50, "two prompts share an id");
  assert.equal(new Set(START_SECTIONS.map((s) => s.id)).size, START_SECTIONS.length);
  for (const p of all) assert.match(p.text, /\[[^\]]+\]/, `${p.title}: no [brackets] to fill in`);
});

test("Start prompts carry the worked example answer from their guide for every prompt", () => {
  const all = resolveStartSections().flatMap((s) => s.prompts);
  const withAnswer = all.filter((p) => p.answer);
  assert.ok(withAnswer.length === all.length, `only ${withAnswer.length} examples`);
  for (const p of withAnswer) assert.doesNotMatch(p.answer!, /\[[^\]]+\]/, `${p.title}: example still has [brackets]`);
});
