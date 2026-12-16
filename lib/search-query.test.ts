// Run with: npx tsx --test lib/search-query.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { contentWords, searchQueryForDb, matchCollections, searchTermForms, titleLikeNeedles } from "./search-query";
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

test("plural occupation terms gain the singular, and the singular stays one form", () => {
  assert.deepEqual(searchTermForms("farriers"), ["farriers", "farrier"]);
  assert.deepEqual(searchTermForms("farrier"), ["farrier"]);
  assert.deepEqual(searchTermForms("stonemasons"), ["stonemasons", "stonemason"]);
  assert.deepEqual(searchTermForms("stonemason"), ["stonemason"]);
  assert.deepEqual(searchTermForms("thatchers"), ["thatchers", "thatcher"]);
  assert.deepEqual(searchTermForms("thatcher"), ["thatcher"]);
  assert.deepEqual(searchTermForms("plumbers"), ["plumbers", "plumber"]);
  assert.deepEqual(searchTermForms("plumber"), ["plumber"]);
  assert.deepEqual(searchTermForms("teachers"), ["teachers", "teacher"]);
  assert.deepEqual(searchTermForms("teacher"), ["teacher"]);
  assert.deepEqual(searchTermForms("nurses"), ["nurses", "nurse"]);
  assert.deepEqual(searchTermForms("masalas"), ["masalas", "masala"]);
  assert.deepEqual(searchTermForms("masala"), ["masala"]);
  assert.deepEqual(searchTermForms("samosas"), ["samosas", "samosa"]);
  assert.deepEqual(searchTermForms("chapatis"), ["chapatis", "chapati"]);
  assert.deepEqual(searchTermForms("dosas"), ["dosas", "dosa"]);
  assert.deepEqual(searchTermForms("puris"), ["puris", "puri"]);
  assert.deepEqual(searchTermForms("bhajans"), ["bhajans", "bhajan"]);
  assert.deepEqual(searchTermForms("mantras"), ["mantras", "mantra"]);
});

test("ies becomes y, and a singular ending in consonant-y gains ies", () => {
  assert.deepEqual(searchTermForms("cities"), ["cities", "city", "citie"]);
  assert.deepEqual(searchTermForms("city"), ["city", "cities"]);
  assert.deepEqual(searchTermForms("bakeries"), ["bakeries", "bakery", "bakerie"]);
  assert.deepEqual(searchTermForms("bakery"), ["bakery", "bakeries"]);
  assert.deepEqual(searchTermForms("cookies"), ["cookies", "cooky", "cookie"]);
  assert.deepEqual(searchTermForms("cookie"), ["cookie"]);
  assert.deepEqual(searchTermForms("curry"), ["curry", "curries"]);
  assert.deepEqual(searchTermForms("boxes"), ["boxes", "box"]);
  assert.deepEqual(searchTermForms("churches"), ["churches", "church"]);
  assert.deepEqual(searchTermForms("glasses"), ["glasses", "glass"]);
});

test("short words, numbers, filler, and non-plurals are not rewritten", () => {
  for (const word of [
    "bus", "gas", "cats", "moms", "news", "this", "ai", "us",
    "business", "glass", "campus", "famous", "analysis", "physics", "mathematics",
    "christmas", "diabetes", "series", "species", "maths", "clothes", "basis", "tennis",
    "buses", "gases",
    "prompts", "prompt", "hindus",
    "diwali", "annaprashan", "yoga", "holi", "navratri", "biryani",
    "90s", "h1b", "ps5", "365",
  ]) {
    assert.deepEqual(searchTermForms(word), [word], word);
  }
});

test("title needles cover both numbers without a third pattern", () => {
  assert.deepEqual(titleLikeNeedles("farriers"), ["farrier"]);
  assert.deepEqual(titleLikeNeedles("farrier"), ["farrier"]);
  assert.deepEqual(titleLikeNeedles("Teachers"), ["teacher"]);
  assert.deepEqual(titleLikeNeedles("Teacher"), ["Teacher"]);
  assert.deepEqual(titleLikeNeedles("stonemasons"), ["stonemason"]);
  assert.deepEqual(titleLikeNeedles("thatchers"), ["thatcher"]);
  assert.deepEqual(titleLikeNeedles("city"), ["city", "cities"]);
  assert.deepEqual(titleLikeNeedles("cities"), ["city", "citie"]);
  assert.deepEqual(titleLikeNeedles("cookies"), ["cooky", "cookie"]);
  assert.deepEqual(titleLikeNeedles("diwali poster"), ["diwali poster"]);
  assert.deepEqual(titleLikeNeedles("annaprashan"), ["annaprashan"]);
  assert.deepEqual(titleLikeNeedles("yoga"), ["yoga"]);
  assert.deepEqual(titleLikeNeedles("90s"), ["90s"]);
  for (const q of ["farriers", "teachers", "city", "cities", "cookies", "bakery", "masalas", "diwali"]) {
    assert.ok(titleLikeNeedles(q).length <= 2, q);
  }
});

test("unrelated or empty queries match no collection", () => {
  assert.deepEqual(matchCollections("tatkal ticket", COLLECTIONS), []);
  assert.deepEqual(matchCollections("chatgpt", COLLECTIONS).filter((c) => c.slug === "ai-prompts-for-teachers"), []);
  assert.deepEqual(matchCollections("", COLLECTIONS), []);
  assert.ok(matchCollections("ai prompts for marketing", COLLECTIONS).length <= 2);
});
