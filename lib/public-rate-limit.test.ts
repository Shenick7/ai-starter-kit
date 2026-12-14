import { test } from "node:test";
import assert from "node:assert/strict";
import { makeLimiter } from "./public-rate-limit";
test("limits per key and resets at window boundary", () => {
  const hit = makeLimiter(2, 1000);
  assert.equal(hit("a", 0), 0);
  assert.equal(hit("a", 1), 0);
  assert.equal(hit("a", 2), 1);
  assert.equal(hit("b", 2), 0);
  assert.equal(hit("a", 1000), 0);
});
test("bounds memory and reclaims expired buckets", () => {
  const hit = makeLimiter(1, 1000, 1);
  assert.equal(hit("a", 0), 0);
  assert.equal(hit("b", 1), 1);
  assert.equal(hit("b", 1000), 0);
});
