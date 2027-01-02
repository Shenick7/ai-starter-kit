import { test } from "node:test";
import assert from "node:assert/strict";
import {
  dispatchMcp,
  encodeSse,
  handleMcpMessage,
  mcpDiscovery,
  mcpHeaders,
  mcpToolNames,
  parseMcpJson,
  prefersEventStream,
  type McpLibrary,
} from "./mcp";

function library(): McpLibrary {
  return {
    async search(query) {
      return {
        categories: [{ slug: "yoga", name: "Yoga", promptCount: 1025 }],
        prompts: [{ id: "yoga-1", title: `Match ${query}`, text: "Breathe for [minutes].", category: "yoga" }],
      };
    },
    async listCategories(page, limit) {
      return {
        total: 2,
        categories: page === 1 ? [{ slug: "cooking", name: "Cooking", promptCount: 1025 }] : [],
      };
    },
    async getCategoryPrompts(slug, page, limit) {
      if (slug !== "yoga") return null;
      return {
        category: { slug: "yoga", name: "Yoga", promptCount: 1025 },
        prompts: [{ id: "yoga-1", title: "Morning flow", text: "Plan a practice.", category: "yoga" }].slice(0, limit),
        total: 1025,
      };
    },
    async stats() {
      return { totalPrompts: 1_000_000, completeCategories: 900, source: "database" };
    },
  };
}

function textOf(response: unknown): Record<string, unknown> {
  const result = (response as { result: { content: { text: string }[] } }).result;
  return JSON.parse(result.content[0].text) as Record<string, unknown>;
}

test("initialize, tools/list, and ping speak JSON-RPC", async () => {
  const lib = library();
  const init = await handleMcpMessage({
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "test", version: "0" } },
  }, lib);
  const initResult = (init as { result: { protocolVersion: string; serverInfo: { name: string } } }).result;
  assert.equal(initResult.protocolVersion, "2024-11-05");
  assert.equal(initResult.serverInfo.name, "aikitstart");

  const unknown = await handleMcpMessage({
    jsonrpc: "2.0",
    id: 2,
    method: "initialize",
    params: { protocolVersion: "1999-01-01" },
  }, lib);
  assert.equal((unknown as { result: { protocolVersion: string } }).result.protocolVersion, "2025-03-26");

  const tools = await handleMcpMessage({ jsonrpc: "2.0", id: 3, method: "tools/list" }, lib);
  const names = ((tools as { result: { tools: { name: string }[] } }).result.tools).map((tool) => tool.name);
  assert.deepEqual(names, mcpToolNames());
  assert.deepEqual(names, ["search_prompts", "list_categories", "get_category_prompts", "get_library_stats"]);

  const ping = await handleMcpMessage({ jsonrpc: "2.0", id: "p", method: "ping" }, lib);
  assert.deepEqual((ping as { result: object }).result, {});
});

test("tools/call reads prompts, categories, and live stats", async () => {
  const lib = library();
  const search = await handleMcpMessage({
    jsonrpc: "2.0",
    id: 4,
    method: "tools/call",
    params: { name: "search_prompts", arguments: { query: "yoga", limit: 5 } },
  }, lib);
  const found = textOf(search);
  assert.equal(found.license, "CC-BY-4.0");
  assert.equal((found.prompts as { url: string }[])[0].url, "https://aikitstart.com/prompts/yoga");

  const categories = await handleMcpMessage({
    jsonrpc: "2.0",
    id: 5,
    method: "tools/call",
    params: { name: "list_categories", arguments: { page: 1, limit: 10 } },
  }, lib);
  const listed = textOf(categories);
  assert.equal(listed.total, 2);
  assert.equal((listed.categories as { slug: string }[])[0].slug, "cooking");

  const prompts = await handleMcpMessage({
    jsonrpc: "2.0",
    id: 6,
    method: "tools/call",
    params: { name: "get_category_prompts", arguments: { category: "yoga" } },
  }, lib);
  const page = textOf(prompts);
  assert.equal(page.total, 1025);
  assert.equal(page.promptsUrl, "https://aikitstart.com/api/open/prompts/yoga");
  assert.equal((page.prompts as { title: string }[])[0].title, "Morning flow");

  const missing = await handleMcpMessage({
    jsonrpc: "2.0",
    id: 7,
    method: "tools/call",
    params: { name: "get_category_prompts", arguments: { category: "missing" } },
  }, lib);
  assert.equal((missing as { result: { isError: boolean } }).result.isError, true);

  const stats = await handleMcpMessage({
    jsonrpc: "2.0",
    id: 8,
    method: "tools/call",
    params: { name: "get_library_stats" },
  }, lib);
  const totals = textOf(stats);
  assert.equal(totals.totalPrompts, 1_000_000);
  assert.equal(totals.completeCategories, 900);
});

test("unknown methods, bad params, and notifications stay within JSON-RPC", async () => {
  const lib = library();
  const missing = await handleMcpMessage({ jsonrpc: "2.0", id: 9, method: "resources/list" }, lib);
  assert.equal((missing as { error: { code: number } }).error.code, -32601);

  const bad = await handleMcpMessage({ jsonrpc: "2.0", id: 10, method: "tools/call", params: {} }, lib);
  assert.equal((bad as { error: { code: number } }).error.code, -32602);

  const invalid = await handleMcpMessage({ hello: "no" }, lib);
  assert.equal((invalid as { error: { code: number } }).error.code, -32600);

  assert.equal(await handleMcpMessage({ jsonrpc: "2.0", method: "notifications/initialized" }, lib), null);
  const batch = await dispatchMcp([{ jsonrpc: "2.0", method: "notifications/initialized" }], lib);
  assert.equal(batch.status, 202);
  assert.equal(batch.payload, null);

  const parsed = parseMcpJson("{");
  assert.equal(parsed.ok, false);
  assert.equal(prefersEventStream("text/event-stream"), true);
  assert.equal(prefersEventStream("application/json, text/event-stream"), false);
  assert.match(encodeSse({ ok: true }), /^event: message\ndata: /);
  assert.equal(mcpHeaders("application/json")["Access-Control-Allow-Origin"], "*");
  const discovery = mcpDiscovery();
  assert.equal(discovery.endpoint, "https://aikitstart.com/api/mcp");
  assert.deepEqual(discovery.tools.map((tool) => tool.name), mcpToolNames());
});
