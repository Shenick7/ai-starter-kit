import { test } from "node:test";
import assert from "node:assert/strict";
import { refreshPromptStatsIfStale } from "./prompt-schema";

test("stats refresh checks freshness and retains concurrent update guard", async () => {
  let query = "";
  const sql = (async (parts: TemplateStringsArray) => {
    query = parts.join(" ");
    return [];
  }) as unknown as Parameters<typeof refreshPromptStatsIfStale>[0];
  assert.equal(await refreshPromptStatsIfStale(sql), false);
  assert.match(query, /having not exists\s*\(/i);
  assert.match(query, /updated_at >= now\(\) - interval '10 minutes'/i);
  assert.match(query, /where prompt_stats.updated_at < now\(\) - interval '10 minutes'/i);
  assert.match(query, /from prompt_categories/i);
});
test("stats refresh reports an actual update", async () => {
  const sql = (async () => [{ id: 1 }]) as unknown as Parameters<typeof refreshPromptStatsIfStale>[0];
  assert.equal(await refreshPromptStatsIfStale(sql), true);
});
