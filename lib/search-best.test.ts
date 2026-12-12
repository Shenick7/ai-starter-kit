// Best matches on the search page: hand-written guides and prompts first.
// Run with: npx tsx --test lib/search-best.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { bestGuides, bestPrompts, searchWords } from "./search-best";
import { ALL_GUIDES } from "./all-guides";
import type { Guide } from "./guides";
import type { Prompt } from "./prompt-types";

const prompt = (id: string, title: string, text: string, category = "business"): Prompt =>
  ({ id, title, text, category } as Prompt);

test("searchWords drops filler words and short bits", () => {
  assert.deepEqual(searchWords("ChatGPT prompts for my bike service"), ["bike", "service"]);
  assert.deepEqual(searchWords("a"), []);
});

test("every word must match, at the start of a word", () => {
  const list = [
    prompt("1", "Bike service reminder", "Remind customers their bikes are due."),
    prompt("2", "Restart your day", "Start fresh with art."),
    prompt("3", "Car wash offer", "A service offer for cars."),
  ];
  assert.deepEqual(bestPrompts("bike service", list, () => undefined).map((p) => p.id), ["1"]);
  assert.deepEqual(bestPrompts("art", list, () => undefined).map((p) => p.id), ["2"]);
  assert.deepEqual(bestPrompts("bikes", list, () => undefined).map((p) => p.id), ["1"]);
});

test("title hits come before text hits", () => {
  const list = [
    prompt("1", "Daily plan", "Plan a bike service day."),
    prompt("2", "Bike service checklist", "Steps."),
  ];
  assert.deepEqual(bestPrompts("bike service", list, () => undefined).map((p) => p.id), ["2", "1"]);
});

test("category name counts toward a match", () => {
  const list = [prompt("1", "Festival offer", "Write an offer.", "kirana")];
  assert.deepEqual(bestPrompts("kirana offer", list, () => "Kirana shop").map((p) => p.id), ["1"]);
});

test("limits are kept", () => {
  const list = Array.from({ length: 20 }, (_, i) => prompt(String(i), "Shop offer", "Offer."));
  assert.equal(bestPrompts("offer", list, () => undefined).length, 6);
});

test("the two-wheeler parts guide is found for a bike parts search", () => {
  const hits = bestGuides("two wheeler parts", ALL_GUIDES);
  assert.ok(hits.some((g) => g.slug === "chatgpt-prompts-for-two-wheeler-parts-shops"));
});

test("a guide needs every word", () => {
  const g: Guide = { slug: "bakery", title: "Prompts for bakeries", description: "Cakes.", minutes: 3, body: [] };
  assert.deepEqual(bestGuides("bakeries", [g]).map((x) => x.slug), ["bakery"]);
  assert.deepEqual(bestGuides("bakeries dentist", [g]), []);
});
