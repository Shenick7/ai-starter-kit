import { test } from "node:test";
import assert from "node:assert/strict";
import {
  SHOP_TOOLS,
  addGst,
  afterDiscount,
  breakEven,
  buyGetDiscount,
  emi,
  formatINR,
  marginFrom,
  perUnit,
  percentOff,
  priceForMargin,
  readAmount,
  removeGst,
  toolBySlug,
  waLink,
  waNumber,
} from "./shop-tools";

test("tools have unique slugs and can be found", () => {
  assert.equal(new Set(SHOP_TOOLS.map((t) => t.slug)).size, SHOP_TOOLS.length);
  for (const t of SHOP_TOOLS) assert.equal(toolBySlug(t.slug), t);
  assert.equal(toolBySlug("nope"), undefined);
});

test("GST added and removed", () => {
  assert.deepEqual(addGst(1000, 18), { base: 1000, gst: 180, total: 1180, half: 90 });
  assert.deepEqual(removeGst(1180, 18), { base: 1000, gst: 180, total: 1180, half: 90 });
  assert.deepEqual(removeGst(105, 5), { base: 100, gst: 5, total: 105, half: 2.5 });
  assert.equal(removeGst(999, 18).base, 846.61);
});

test("margin, markup and price for a margin", () => {
  assert.deepEqual(marginFrom(80, 100), { profit: 20, margin: 20, markup: 25 });
  assert.deepEqual(marginFrom(0, 0), { profit: 0, margin: 0, markup: 0 });
  assert.equal(priceForMargin(80, 20), 100);
  assert.equal(priceForMargin(80, 100), null);
});

test("discounts", () => {
  assert.deepEqual(afterDiscount(1500, 10), { offer: 1350, saved: 150 });
  assert.deepEqual(afterDiscount(100, 150), { offer: 0, saved: 100 });
  assert.equal(percentOff(1000, 750), 25);
  assert.equal(buyGetDiscount(2, 1), 33.33);
  assert.equal(buyGetDiscount(0, 1), 0);
});

test("amounts read and print the Indian way", () => {
  assert.equal(readAmount("₹1,25,000.50"), 125000.5);
  assert.equal(readAmount("abc"), 0);
  assert.equal(formatINR(125000.5), "₹1,25,000.50");
  assert.equal(formatINR(1180), "₹1,180");
  assert.equal(formatINR(12345678), "₹1,23,45,678");
  assert.equal(formatINR(99), "₹99");
});

test("WhatsApp numbers and links", () => {
  assert.equal(waNumber("98765 43210"), "919876543210");
  assert.equal(waNumber("+91 98765-43210"), "919876543210");
  assert.equal(waNumber("098765 43210"), "919876543210");
  assert.equal(waNumber("12345"), null);
  assert.equal(waLink("9876543210", "Hi, is this in stock?"), "https://wa.me/919876543210?text=Hi%2C%20is%20this%20in%20stock%3F");
  assert.equal(waLink("9876543210", ""), "https://wa.me/919876543210");
  assert.equal(waLink("123", "hi"), null);
});

test("EMI, break-even and price per unit", () => {
  // 1 lakh at 12% a year for 12 months: EMI 8,884.88
  assert.deepEqual(emi(100000, 12, 12), { emi: 8884.88, interest: 6618.55, total: 106618.55 });
  assert.deepEqual(emi(12000, 0, 12), { emi: 1000, interest: 0, total: 12000 });
  assert.equal(emi(0, 12, 12), null);
  assert.equal(emi(1000, 12, 0), null);
  assert.deepEqual(breakEven(30000, 100, 70), { perItem: 30, units: 1000, revenue: 100000 });
  assert.deepEqual(breakEven(1000, 10, 7), { perItem: 3, units: 334, revenue: 3340 });
  assert.equal(breakEven(1000, 50, 60), null);
  assert.equal(perUnit(120, 0.5), 240);
  assert.equal(perUnit(450, 2), 225);
  assert.equal(perUnit(10, 0), null);
});
