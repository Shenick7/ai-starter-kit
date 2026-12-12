// Step-by-step maths helper: prompts for each mode, limits and safe defaults.
// Run with: npx tsx --test lib/math-steps.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_MATH_INPUT, MATH_MODES, PROBLEM_MAX, buildMathPrompt } from "./math-steps";

test("solve mode asks for every step and a check", () => {
  const p = buildMathPrompt({ ...DEFAULT_MATH_INPUT, problem: "2x + 5 = 17" });
  assert.match(p, /Solve this step by step: 2x \+ 5 = 17/);
  assert.match(p, /putting it back into the original problem/);
  assert.match(p, /Class 9 and 10/);
});

test("check mode includes the working and holds back the answer", () => {
  const p = buildMathPrompt({ ...DEFAULT_MATH_INPUT, mode: "check", problem: "3x = 12", working: "x = 12 - 3\nx = 9" });
  assert.match(p, /x = 12 - 3\nx = 9/);
  assert.match(p, /first mistake/);
});

test("every mode builds a prompt, even with an empty problem", () => {
  for (const m of MATH_MODES) {
    const p = buildMathPrompt({ ...DEFAULT_MATH_INPUT, mode: m.id });
    assert.ok(p.length > 100, m.id);
    assert.match(p, /\[type the problem here/);
  }
});

test("unknown level or language falls back, long input is cut", () => {
  const p = buildMathPrompt({ ...DEFAULT_MATH_INPUT, level: "PhD", language: "Klingon", problem: "x".repeat(PROBLEM_MAX + 50) });
  assert.match(p, /Class 9 and 10/);
  assert.match(p, /Answer in English/);
  assert.ok(!p.includes("x".repeat(PROBLEM_MAX + 1)));
});
