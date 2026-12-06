// Tests for lib/category-requests.ts (Issue #15: "Request a category" box).
// Run: npx tsx --test lib/category-requests.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { validateTopic, slugifyTopic } from "./category-requests";

test("validateTopic rejects empty and too-short topics", () => {
  assert.equal(validateTopic("").ok, false);
  assert.equal(validateTopic("   ").ok, false);
  assert.equal(validateTopic("ab").ok, false);
});

test("validateTopic rejects URLs", () => {
  assert.equal(validateTopic("https://example.com/x").ok, false);
  assert.equal(validateTopic("www.foo.com").ok, false);
});

test("validateTopic accepts a real topic", () => {
  assert.deepEqual(validateTopic("weekly meal plans"), { ok: true });
});

test("slugifyTopic lowercases and dasherizes", () => {
  assert.equal(slugifyTopic("Weekly Meal Plans for Busy Families!"), "weekly-meal-plans-for-busy-families");
});

test("slugifyTopic is case/space-insensitive", () => {
  assert.equal(slugifyTopic("  Weekly   Meal Plans "), slugifyTopic("weekly meal plans"));
});
