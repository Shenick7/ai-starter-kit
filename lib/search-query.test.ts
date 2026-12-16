// Run with: npx tsx --test lib/search-query.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { contentWords, searchQueryForDb, matchCollections, searchTermForms } from "./search-query";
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
  assert.deepEqual(searchTermForms("taxes"), ["taxes", "tax"]);
  assert.deepEqual(searchTermForms("tax"), ["tax"]);
  assert.deepEqual(searchTermForms("notes"), ["notes", "note"]);
  assert.deepEqual(searchTermForms("note"), ["note"]);
  assert.deepEqual(searchTermForms("coopers"), ["coopers", "cooper"]);
  assert.deepEqual(searchTermForms("cooper"), ["cooper"]);
  assert.deepEqual(searchTermForms("masalas"), ["masalas", "masala"]);
  assert.deepEqual(searchTermForms("masala"), ["masala"]);
  assert.deepEqual(searchTermForms("samosas"), ["samosas", "samosa"]);
  assert.deepEqual(searchTermForms("chapatis"), ["chapatis", "chapati"]);
  assert.deepEqual(searchTermForms("dosas"), ["dosas", "dosa"]);
  assert.deepEqual(searchTermForms("puris"), ["puris", "puri"]);
  assert.deepEqual(searchTermForms("bhajans"), ["bhajans", "bhajan"]);
  assert.deepEqual(searchTermForms("mantras"), ["mantras", "mantra"]);
});

test("ies becomes y, and es is stripped only after s, x, z, ch, or sh", () => {
  assert.deepEqual(searchTermForms("cities"), ["cities", "city"]);
  assert.deepEqual(searchTermForms("city"), ["city", "cities"]);
  assert.deepEqual(searchTermForms("bakeries"), ["bakeries", "bakery"]);
  assert.deepEqual(searchTermForms("bakery"), ["bakery", "bakeries"]);
  assert.deepEqual(searchTermForms("cookies"), ["cookies", "cooky"]);
  assert.deepEqual(searchTermForms("cookie"), ["cookie"]);
  assert.deepEqual(searchTermForms("curry"), ["curry", "curries"]);
  assert.deepEqual(searchTermForms("boxes"), ["boxes", "box"]);
  assert.deepEqual(searchTermForms("churches"), ["churches", "church"]);
  assert.deepEqual(searchTermForms("dishes"), ["dishes", "dish"]);
  assert.deepEqual(searchTermForms("glasses"), ["glasses", "glass"]);
  assert.deepEqual(searchTermForms("taxes"), ["taxes", "tax"]);
});

test("short words, numbers, filler, and non-plurals are not rewritten", () => {
  for (const word of [
    "bus", "gas", "cats", "moms", "news", "this", "ai", "us",
    "business", "glass", "campus", "famous", "analysis", "physics", "mathematics",
    "christmas", "diabetes", "series", "species", "maths", "clothes", "basis", "tennis",
    "buses", "gases", "canvas",
    "prompts", "prompt", "hindus",
    "diwali", "annaprashan", "yoga", "holi", "navratri", "biryani",
    "90s", "h1b", "ps5", "365",
  ]) {
    assert.deepEqual(searchTermForms(word), [word], word);
  }
});

test("unrelated or empty queries match no collection", () => {
  assert.deepEqual(matchCollections("tatkal ticket", COLLECTIONS), []);
  assert.deepEqual(matchCollections("chatgpt", COLLECTIONS).filter((c) => c.slug === "ai-prompts-for-teachers"), []);
  assert.deepEqual(matchCollections("", COLLECTIONS), []);
  assert.ok(matchCollections("ai prompts for marketing", COLLECTIONS).length <= 2);
});
