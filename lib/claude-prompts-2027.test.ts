// 100 Claude prompts for 2027: counts, unique ids and usable blanks.
// Run with: npx tsx --test lib/claude-prompts-2027.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { CLAUDE_PROMPTS_2027, PROMPT_SECTIONS, promptId, promptsInSection } from "./claude-prompts-2027";
import { findBlanks, MAX_BLANKS } from "./blanks";

test("there are exactly 100 prompts, ten in each section", () => {
  assert.equal(CLAUDE_PROMPTS_2027.length, 100);
  assert.equal(PROMPT_SECTIONS.length, 10);
  for (const s of PROMPT_SECTIONS) assert.equal(promptsInSection(s.id).length, 10, s.id);
});

test("titles, ids and texts are unique", () => {
  const ids = new Set<string>();
  const texts = new Set<string>();
  for (const x of CLAUDE_PROMPTS_2027) {
    const id = promptId(x);
    assert.ok(!ids.has(id), `duplicate ${id}`);
    assert.ok(!texts.has(x.text), `duplicate text in ${id}`);
    ids.add(id);
    texts.add(x.text);
  }
});

test("every prompt has fill-in blanks within the limit", () => {
  for (const x of CLAUDE_PROMPTS_2027) {
    const blanks = findBlanks(x.text);
    assert.ok(blanks.length >= 1, `${x.title} has no blanks`);
    const all = [...x.text.matchAll(/\[([^\[\]\n]{1,60})\]/g)].map((m) => m[1].toLowerCase());
    assert.ok(new Set(all).size <= MAX_BLANKS, `${x.title} has too many blanks`);
    assert.ok(x.text.length <= 400, `${x.title} is too long`);
  }
});

test("no dashes in our own wording", () => {
  for (const x of CLAUDE_PROMPTS_2027) assert.doesNotMatch(`${x.title} ${x.text}`, /[—–]/, x.title);
});
