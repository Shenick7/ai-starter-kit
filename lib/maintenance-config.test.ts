import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("maintenance mode retains newsletter and disables scheduled ingestion", () => {
  const config = JSON.parse(readFileSync("vercel.json", "utf8"));
  assert.deepEqual(config.crons, [{ path: "/api/cron/newsletter", schedule: "30 3 * * 1" }]);
  assert.ok(config.ignoreCommand.includes("aikitstart-v2/phase-1"));
  for (const path of ["app/api/cron/ingest/route.ts", "app/api/cron/blob-enqueue/route.ts"]) {
    assert.match(readFileSync(path, "utf8"), /export async function GET/);
  }
});
