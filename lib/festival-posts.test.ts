import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_INPUT,
  FESTIVALS,
  FESTIVAL_PACKS,
  LANGUAGES,
  MAKER_FIELD_MAX,
  PLACES,
  buildFestivalPrompt,
  cleanField,
  packWeekday,
} from "./festival-posts";

test("maker options have unique ids and the default points at real ones", () => {
  assert.equal(new Set(FESTIVALS.map((f) => f.id)).size, FESTIVALS.length);
  assert.equal(new Set(PLACES.map((p) => p.id)).size, PLACES.length);
  assert.ok(FESTIVALS.some((f) => f.id === DEFAULT_INPUT.festival));
  assert.ok(PLACES.some((p) => p.id === DEFAULT_INPUT.place));
  assert.ok((LANGUAGES as readonly string[]).includes(DEFAULT_INPUT.language));
  assert.ok(FESTIVALS.some((f) => f.id === "none"));
});

test("empty boxes leave fill-in brackets", () => {
  const text = buildFestivalPrompt(DEFAULT_INPUT);
  assert.ok(text.includes("[your shop name]"));
  assert.ok(text.includes("[your offer"));
  assert.ok(text.includes("Pongal"));
  assert.ok(text.includes("Tamil and English"));
});

test("typed answers go in, cleaned and capped", () => {
  const text = buildFestivalPrompt({
    shopName: "  Sri   Murugan Silks ",
    sells: "sarees",
    offer: "x".repeat(500),
    festival: "republic-day",
    place: "poster",
    language: "Hindi",
  });
  assert.ok(text.includes("Shop name: Sri Murugan Silks"));
  assert.ok(text.includes("What we sell: sarees"));
  assert.ok(text.includes(`Offer: ${"x".repeat(MAKER_FIELD_MAX)}\n`));
  assert.ok(text.includes("national emblem"));
  assert.ok(text.includes("picture idea"));
  assert.ok(text.includes("Language: Hindi."));
  assert.equal(cleanField("a\n\nb"), "a b");
});

test("unknown choices fall back safely", () => {
  const text = buildFestivalPrompt({ ...DEFAULT_INPUT, festival: "nope", place: "nope", language: "Klingon" });
  assert.ok(text.includes("simple offer post"));
  assert.ok(text.includes("Language: English."));
  assert.ok(text.includes("WhatsApp status"));
});

test("packs: unique ids and titles, brackets in every prompt, real dates", () => {
  assert.equal(new Set(FESTIVAL_PACKS.map((p) => p.id)).size, FESTIVAL_PACKS.length);
  for (const pack of FESTIVAL_PACKS) {
    assert.match(pack.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(pack.prompts.length >= 3, pack.id);
    assert.equal(new Set(pack.prompts.map((p) => p.title)).size, pack.prompts.length, pack.id);
    for (const p of pack.prompts) assert.match(p.text, /\[[^\]]+\]/, p.title);
  }
  const byId = Object.fromEntries(FESTIVAL_PACKS.map((p) => [p.id, packWeekday(p)]));
  assert.equal(byId["new-year"], "Friday, 1 January 2027");
  assert.equal(byId["pongal"], "Friday, 15 January 2027");
  assert.equal(byId["republic-day"], "Tuesday, 26 January 2027");
});
