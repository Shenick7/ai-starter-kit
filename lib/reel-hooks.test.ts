import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_HOOK_INPUT,
  FORMATS,
  HOOK_COUNT,
  HOOK_GROUPS,
  HOOK_LANGUAGES,
  HOOK_STYLES,
  buildHookPrompt,
  buildScriptPrompt,
} from "./reel-hooks";

test("groups and styles have unique ids, and every hook names a real style", () => {
  assert.equal(new Set(HOOK_GROUPS.map((g) => g.id)).size, HOOK_GROUPS.length);
  assert.equal(new Set(HOOK_STYLES.map((s) => s.id)).size, HOOK_STYLES.length);
  const styleIds = new Set(HOOK_STYLES.map((s) => s.id));
  for (const g of HOOK_GROUPS) {
    assert.equal(g.hooks.length, 6, g.id);
    for (const h of g.hooks) assert.ok(styleIds.has(h.style), `${g.id}: ${h.text}`);
  }
  const all = HOOK_GROUPS.flatMap((g) => g.hooks.map((h) => h.text));
  assert.equal(new Set(all).size, all.length, "no hook is listed twice");
  assert.equal(HOOK_COUNT, all.length);
});

test("defaults point at real options and empty boxes leave brackets", () => {
  assert.ok(FORMATS.some((f) => f.id === DEFAULT_HOOK_INPUT.format));
  assert.ok((HOOK_LANGUAGES as readonly string[]).includes(DEFAULT_HOOK_INPUT.language));
  const text = buildHookPrompt(DEFAULT_HOOK_INPUT);
  assert.ok(text.includes("[your shop name]"));
  assert.ok(text.includes("[your town or area]"));
  assert.ok(text.includes("Instagram Reel"));
  assert.ok(text.includes("don't invent prices"));
});

test("typed answers go in cleaned and capped; unknown options fall back", () => {
  const text = buildHookPrompt({ shopName: "  Ambur   Biryani Point ", sells: "x".repeat(500), town: "Ambur", format: "nope", language: "Klingon" });
  assert.ok(text.includes("I run Ambur Biryani Point, a small business in Ambur."));
  assert.ok(!text.includes("x".repeat(121)));
  assert.ok(text.includes("Instagram Reel"));
  assert.ok(text.includes("Write them in English"));
});

test("script prompt lists the group's hooks in order", () => {
  const g = HOOK_GROUPS[0];
  const text = buildScriptPrompt(g);
  assert.ok(text.includes(`1. ${g.hooks[0].text}`));
  assert.ok(text.includes(`6. ${g.hooks[5].text}`));
});
