import { test } from "node:test";
import assert from "node:assert/strict";
import { GIFT_KITS, getGiftKit, giftKitFile } from "./gift-kits";

test("three gift kits with unique slugs", () => {
  assert.equal(GIFT_KITS.length, 3);
  assert.equal(new Set(GIFT_KITS.map((k) => k.slug)).size, GIFT_KITS.length);
  for (const k of GIFT_KITS) assert.match(k.slug, /^[a-z0-9-]+$/);
});

test("every prompt has fill-in brackets and the shop block", () => {
  for (const k of GIFT_KITS) {
    assert.match(k.prompt, /\[[^\]]+\]/);
    assert.ok(k.prompt.includes("ABOUT MY SHOP"), k.slug);
    assert.ok(k.youGet.length >= 3, k.slug);
  }
});

test("downloaded file names the kit and links back", () => {
  const kit = getGiftKit("whatsapp-helper");
  assert.ok(kit);
  const file = giftKitFile(kit, "https://example.com");
  assert.ok(file.startsWith(kit.title));
  assert.ok(file.includes("https://example.com/gift"));
  assert.ok(file.includes(kit.prompt));
  assert.equal(getGiftKit("nope"), undefined);
});
