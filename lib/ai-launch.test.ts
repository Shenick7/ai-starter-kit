import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CHATGPT_QUERY_BASE,
  CLAUDE_QUERY_BASE,
  GEMINI_APP_URL,
  GROK_QUERY_BASE,
  LAUNCH_URL_MAX,
  chatGptUrl,
  claudeUrl,
  grokUrl,
  queryLaunchUrl,
  wellFormed,
} from "./ai-launch";

test("launch URLs prefill ChatGPT, Claude and Grok and leave Gemini as a plain app link", () => {
  const text = "Plan a week of [school lunches] for [one child].";
  const encoded = encodeURIComponent(text);
  assert.equal(chatGptUrl(text), `${CHATGPT_QUERY_BASE}${encoded}`);
  assert.equal(claudeUrl(text), `${CLAUDE_QUERY_BASE}${encoded}`);
  assert.equal(grokUrl(text), `${GROK_QUERY_BASE}${encoded}`);
  assert.equal(GEMINI_APP_URL, "https://gemini.google.com/app");
  assert.equal(GEMINI_APP_URL.includes("?"), false);
});

test("very long prompts are truncated so the launch URL stays openable", () => {
  const text = "word ".repeat(2000);
  for (const url of [chatGptUrl(text), claudeUrl(text), grokUrl(text)]) {
    assert.ok(url.length <= LAUNCH_URL_MAX, `${url.length} ${url.slice(0, 40)}`);
    assert.ok(url.startsWith("https://"));
  }
  const tight = queryLaunchUrl("https://example.com/?q=", "abcdefghij", 30);
  assert.ok(tight.length <= 30);
  assert.ok(tight.startsWith("https://example.com/?q="));
  assert.notEqual(decodeURIComponent(tight.slice("https://example.com/?q=".length)), "abcdefghij");
});

test("a lone surrogate or a clipped emoji never throws", () => {
  assert.equal(wellFormed("a\uD83Db"), "a\uFFFDb");
  assert.equal(wellFormed("ok 😀"), "ok 😀");
  assert.doesNotThrow(() => chatGptUrl("broken \uD83D text"));
  assert.ok(chatGptUrl("broken \uD83D text").includes("%EF%BF%BD"));
  const emoji = "😀".repeat(600);
  for (let max = CHATGPT_QUERY_BASE.length + 1; max < CHATGPT_QUERY_BASE.length + 40; max++) {
    const url = queryLaunchUrl(CHATGPT_QUERY_BASE, emoji, max);
    assert.ok(!url.includes("%EF%BF%BD"));
    assert.doesNotThrow(() => decodeURIComponent(url.slice(CHATGPT_QUERY_BASE.length)));
  }
});
