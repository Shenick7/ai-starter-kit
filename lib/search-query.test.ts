// Run with: npx tsx --test lib/search-query.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { contentWords, searchQueryForDb, matchCollections } from "./search-query";
import { COLLECTIONS } from "./seo-collections";

test("head-term searches drop filler words", () => {
  assert.equal(searchQueryForDb("chatgpt prompts for resume"), "resume");
  assert.equal(searchQueryForDb("ai prompts for teachers"), "teachers");
  assert.equal(searchQueryForDb("ChatGPT prompts for social media"), "social media");
  assert.equal(searchQueryForDb("best ai prompts for writing"), "writing");
  assert.equal(searchQueryForDb("ai image prompts"), "image");
});

test("queries without filler words are unchanged", () => {
  for (const q of ["resume", "social media", "resume writing", "email to my boss".replace(" to my", ""), "  bike service ", "tatkal ticket"]) {
    assert.equal(searchQueryForDb(q), q.trim());
  }
  assert.equal(searchQueryForDb("email to my boss"), "email boss");
});

test("all-filler queries keep the original text", () => {
  assert.equal(searchQueryForDb("free ai prompts"), "free ai prompts");
  assert.equal(searchQueryForDb("chatgpt"), "chatgpt");
  assert.deepEqual(contentWords("free ai prompts"), ["free"]);
});

test("non-latin queries are kept", () => {
  assert.equal(searchQueryForDb("தமிழ்"), "தமிழ்");
});

test("head terms find their curated collection", () => {
  const top = (q: string) => matchCollections(q, COLLECTIONS).map((c) => c.slug);
  assert.equal(top("ai prompts for teachers")[0], "ai-prompts-for-teachers");
  assert.equal(top("chatgpt prompts for resume")[0], "ai-prompts-for-resume-and-jobs");
  assert.equal(top("chatgpt prompts for students")[0], "chatgpt-prompts-for-students");
  assert.equal(top("ai prompts for social media")[0], "ai-prompts-for-social-media");
  assert.equal(top("chatgpt prompts for coding")[0], "ai-prompts-for-coding");
  assert.equal(top("ai image prompts")[0], "ai-image-prompts");
  assert.ok(top("free ai prompts").includes("free-ai-prompts"));
});

test("unrelated or empty queries match no collection", () => {
  assert.deepEqual(matchCollections("tatkal ticket", COLLECTIONS), []);
  assert.deepEqual(matchCollections("chatgpt", COLLECTIONS).filter((c) => c.slug === "ai-prompts-for-teachers"), []);
  assert.deepEqual(matchCollections("", COLLECTIONS), []);
  assert.ok(matchCollections("ai prompts for marketing", COLLECTIONS).length <= 2);
});
