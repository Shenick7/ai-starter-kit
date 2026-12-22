import { test } from "node:test";
import assert from "node:assert/strict";
import {
  EXAMPLE_PROMPTS,
  buildShareQuery,
  improvePrompt,
  parseShareParams,
  scorePrompt,
  shareHref,
} from "./prompt-improver";

const weak = {
  rawPrompt: "Write a leave email to my manager",
  goal: "work" as const,
  tone: "friendly" as const,
  targetAi: "chatgpt" as const,
};

test("scoring is deterministic and stays within 0–100 across five 0–20 criteria", () => {
  const a = scorePrompt(weak.rawPrompt);
  const b = scorePrompt(weak.rawPrompt);
  assert.deepEqual(a, b);
  assert.equal(a.criteria.length, 5);
  assert.ok(a.total >= 0 && a.total <= 100);
  for (const c of a.criteria) {
    assert.equal(c.max, 20);
    assert.ok(c.score >= 0 && c.score <= 20);
    assert.equal(c.checks.length, 4);
    assert.equal(c.score, c.checks.filter((x) => x.passed).length * 5);
  }
  assert.equal(scorePrompt("").total, 0);
});

test("upgrade raises the score, keeps the original topic, and adds the missing checks", () => {
  const result = improvePrompt(weak);
  assert.equal(result.before.total < result.after.total, true);
  assert.ok(result.after.total >= 90);
  assert.match(result.upgradedPrompt, /Write a leave email to my manager/);
  assert.match(result.upgradedPrompt, /You are a senior workplace communication specialist/);
  assert.match(result.upgradedPrompt, /\[manager name\]/);
  assert.match(result.upgradedPrompt, /Tone: friendly/);
  assert.match(result.upgradedPrompt, /Write for ChatGPT/);
  assert.ok(result.added.includes("+ Role"));
  assert.ok(result.added.includes("+ Guardrails"));
  assert.ok(result.added.includes("+ Output format"));
  assert.ok(result.added.includes("+ Verification"));
  assert.deepEqual(improvePrompt(weak), result);
});

test("goal, tone and target AI change the upgraded prompt without dropping the topic", () => {
  const coding = improvePrompt({
    rawPrompt: "Debug a slow Next.js API route",
    goal: "coding",
    tone: "step-by-step",
    targetAi: "claude",
  });
  assert.match(coding.upgradedPrompt, /Debug a slow Next.js API route/);
  assert.match(coding.upgradedPrompt, /senior software engineer/);
  assert.match(coding.upgradedPrompt, /step-by-step/);
  assert.match(coding.upgradedPrompt, /Write for Claude/);
  assert.match(coding.upgradedPrompt, /\[framework and version\]/);

  const travel = improvePrompt({
    rawPrompt: "Plan a 5-day pure-veg Dubai family trip",
    goal: "travel",
    tone: "direct",
    targetAi: "perplexity",
  });
  assert.match(travel.upgradedPrompt, /Plan a 5-day pure-veg Dubai family trip/);
  assert.match(travel.upgradedPrompt, /family travel planner/);
  assert.match(travel.upgradedPrompt, /Write for Perplexity/);
  assert.match(travel.upgradedPrompt, /cite sources/i);
});

test("launch URLs cover every target AI and Gemini requires copy and paste", () => {
  const result = improvePrompt(weak);
  assert.match(result.launch.chatgpt.url, /^https:\/\/chatgpt\.com\/\?q=/);
  assert.match(result.launch.claude.url, /^https:\/\/claude\.ai\/new\?q=/);
  assert.match(result.launch.perplexity.url, /^https:\/\/www\.perplexity\.ai\/search\?q=/);
  assert.match(result.launch.grok.url, /^https:\/\/grok\.com\/\?q=/);
  assert.equal(result.launch.gemini.url, "https://gemini.google.com/app");
  assert.equal(result.launch.gemini.requiresManualPaste, true);
  assert.equal(result.launch.chatgpt.requiresManualPaste, false);
  assert.equal(result.selectedLaunch.id, "chatgpt");
});

test("share query round-trips q, goal, tone and ai", () => {
  const query = buildShareQuery(weak);
  assert.match(query, /q=/);
  assert.match(query, /goal=work/);
  assert.match(query, /tone=friendly/);
  assert.match(query, /ai=chatgpt/);
  assert.deepEqual(parseShareParams(`?${query}`), weak);
  const fallback = parseShareParams("goal=nope&tone=nope&ai=nope");
  assert.equal(fallback.goal, "work");
  assert.equal(fallback.tone, "direct");
  assert.equal(fallback.targetAi, "chatgpt");
});

test("explicit share href round-trips a synthetic marker without using a live user prompt", () => {
  const marker = {
    rawPrompt: "SYNTHETIC_SHARE_MARKER_7f3a",
    goal: "coding" as const,
    tone: "step-by-step" as const,
    targetAi: "claude" as const,
  };
  const href = shareHref("/improve", marker);
  assert.match(href, /^\/improve\?/);
  assert.match(href, /q=SYNTHETIC_SHARE_MARKER_7f3a/);
  const url = new URL(href, "https://aikitstart.com");
  assert.deepEqual(parseShareParams(url.searchParams), marker);
});

test("four one-tap examples keep the advertised wording", () => {
  assert.equal(EXAMPLE_PROMPTS.length, 4);
  assert.deepEqual(
    EXAMPLE_PROMPTS.map((e) => e.rawPrompt),
    [
      "Write a leave email to my manager",
      "Debug a slow Next.js API route",
      "Plan a 5-day pure-veg Dubai family trip",
      "Turn my rough notes into a LinkedIn post",
    ],
  );
  for (const example of EXAMPLE_PROMPTS) {
    const result = improvePrompt(example);
    assert.match(result.upgradedPrompt, new RegExp(example.rawPrompt.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    assert.ok(result.after.total > result.before.total);
  }
});
