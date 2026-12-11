import { test } from "node:test";
import assert from "node:assert/strict";
import { SAVED_LIMIT, isSaved, parseSaved, toggleSaved } from "./saved-prompts";

const a = { title: "A", text: "Write a menu for [cafe]", category: "restaurants" };
const b = { title: "B", text: "Plan a 3-day trip to [city]", category: "travel", useCase: "Trips" };

test("toggleSaved adds to the top and removes on a second toggle", () => {
  let list = toggleSaved([], a, 1);
  list = toggleSaved(list, b, 2);
  assert.deepEqual(list.map((p) => p.title), ["B", "A"]);
  assert.equal(list[0].useCase, "Trips");
  assert.ok(isSaved(list, a.text));
  list = toggleSaved(list, a, 3);
  assert.deepEqual(list.map((p) => p.title), ["B"]);
});

test("the list is capped", () => {
  let list = [] as ReturnType<typeof parseSaved>;
  for (let i = 0; i < SAVED_LIMIT + 5; i++) list = toggleSaved(list, { title: `T${i}`, text: `text ${i}`, category: "x" }, i);
  assert.equal(list.length, SAVED_LIMIT);
  assert.equal(list[0].title, `T${SAVED_LIMIT + 4}`);
});

test("parseSaved survives bad or old data", () => {
  assert.deepEqual(parseSaved(null), []);
  assert.deepEqual(parseSaved("not json"), []);
  assert.deepEqual(parseSaved('{"a":1}'), []);
  const out = parseSaved(JSON.stringify([{ title: "ok", text: "t", category: "c", savedAt: 5 }, { title: 1 }, { title: "no text", text: "" }]));
  assert.equal(out.length, 1);
  assert.equal(out[0].savedAt, 5);
});
