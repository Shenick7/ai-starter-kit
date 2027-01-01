import { test } from "node:test";
import assert from "node:assert/strict";
import { datetimeAttr, formatFreshnessDate, isoTimestamp, parseTimestamp } from "./freshness";
import { seoCounts } from "./seo-counts";

test("missing or invalid timestamps stay hidden", () => {
  assert.equal(parseTimestamp(null), null);
  assert.equal(parseTimestamp(undefined), null);
  assert.equal(parseTimestamp(""), null);
  assert.equal(parseTimestamp("not-a-date"), null);
  assert.equal(formatFreshnessDate(null), null);
  assert.equal(isoTimestamp("nope"), null);
});

test("a real timestamp formats in India time", () => {
  assert.equal(formatFreshnessDate("2026-12-30T13:26:18.457Z"), "30 December 2026");
  assert.equal(formatFreshnessDate("2026-11-10"), "10 November 2026");
  assert.equal(datetimeAttr("2026-11-10"), "2026-11-10");
  assert.equal(isoTimestamp("2026-12-30T13:26:18.457Z"), "2026-12-30T13:26:18.457Z");
});

test("seoCounts prefers the stats timestamp over the render clock", () => {
  const counts = seoCounts({
    categoryCount: 7088,
    totalCount: 7_265_199,
    freeCount: 177_200,
    source: "database",
    updatedAt: "2026-12-30T13:26:18.457Z",
  }, new Date("2027-01-01T20:00:00.000Z"));
  assert.equal(counts.asOf, "30 December 2026");
  assert.equal(counts.updatedAt, "2026-12-30T13:26:18.457Z");
});

test("seoCounts keeps the render clock only when no stats timestamp exists", () => {
  const counts = seoCounts({
    categoryCount: 7088,
    totalCount: 7_265_199,
    freeCount: 177_200,
    source: "database",
  }, new Date("2026-12-08T04:00:00.000Z"));
  assert.equal(counts.asOf, "8 December 2026");
  assert.equal(counts.updatedAt, null);
});
