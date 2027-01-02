import {
  categoriesFeed,
  categoryCard,
  promptsFeed,
  searchFeed,
  type FeedCategory,
  type FeedPrompt,
} from "./open-feed";
import { PUBLIC_ORIGIN, isPublicSlug, licenseMeta, pdfFileUrl, promptsFeedUrl } from "./open-license";

export const MCP_PROTOCOL_VERSIONS = ["2025-03-26", "2024-11-05"] as const;
export const MCP_SERVER_INFO = { name: "aikitstart", version: "1.0.0" };

export type JsonRpcId = string | number | null;

export type McpLibrary = {
  search(query: string, limit: number): Promise<{ categories: FeedCategory[]; prompts: FeedPrompt[] }>;
  listCategories(page: number, limit: number): Promise<{ categories: FeedCategory[]; total: number }>;
  getCategoryPrompts(slug: string, page: number, limit: number): Promise<{
    category: FeedCategory;
    prompts: FeedPrompt[];
    total: number;
  } | null>;
  stats(): Promise<{ totalPrompts: number; completeCategories: number; source: string }>;
};

const TOOLS = [
  {
    name: "search_prompts",
    description: "Search prompts or categories on aikitstart.com by keyword. Returns matching categories and prompts with links back to https://aikitstart.com. Read-only. CC BY 4.0 — attribute AI Starter Kit (https://aikitstart.com).",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Keyword. At least 2 characters." },
        limit: { type: "integer", minimum: 1, maximum: 20, description: "Maximum prompts to return. Default 10." },
      },
      required: ["query"],
      additionalProperties: false,
    },
  },
  {
    name: "list_categories",
    description: "Browse prompt categories with slug, name, prompt count, and URLs. Paginated. Read-only. CC BY 4.0.",
    inputSchema: {
      type: "object",
      properties: {
        page: { type: "integer", minimum: 1, description: "Page number, starting at 1. Default 1." },
        limit: { type: "integer", minimum: 1, maximum: 100, description: "Categories per page. Default 50." },
      },
      additionalProperties: false,
    },
  },
  {
    name: "get_category_prompts",
    description: "Fetch prompts for a category slug. One page at a time (default 25, max 100). The promptsUrl field is the full CC BY 4.0 JSON feed for that category. Read-only.",
    inputSchema: {
      type: "object",
      properties: {
        category: { type: "string", description: "Category slug, such as yoga or cooking." },
        page: { type: "integer", minimum: 1, description: "Page number, starting at 1. Default 1." },
        limit: { type: "integer", minimum: 1, maximum: 100, description: "Prompts per page. Default 25." },
      },
      required: ["category"],
      additionalProperties: false,
    },
  },
  {
    name: "get_library_stats",
    description: "Live total prompts and complete categories on aikitstart.com.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
] as const;

export function mcpToolNames(): string[] {
  return TOOLS.map((tool) => tool.name);
}

/** Browser/discovery document for GET /api/mcp. JSON-RPC stays on POST. */
export function mcpDiscovery() {
  return {
    name: MCP_SERVER_INFO.name,
    version: MCP_SERVER_INFO.version,
    protocolVersion: MCP_PROTOCOL_VERSIONS[0],
    license: "CC BY 4.0",
    source: PUBLIC_ORIGIN,
    endpoint: `${PUBLIC_ORIGIN}/api/mcp`,
    tools: TOOLS.map((tool) => ({ name: tool.name, description: tool.description })),
  };
}

export function rpcError(id: JsonRpcId, code: number, message: string) {
  return { jsonrpc: "2.0" as const, id, error: { code, message } };
}

function rpcResult(id: JsonRpcId, result: unknown) {
  return { jsonrpc: "2.0" as const, id, result };
}

function toolResult(data: unknown, isError = false) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],
    structuredContent: data,
    isError,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function requestId(message: Record<string, unknown>): JsonRpcId | undefined {
  if (!Object.prototype.hasOwnProperty.call(message, "id")) return undefined;
  const id = message.id;
  if (id == null) return null;
  if (typeof id === "string" || typeof id === "number") return id;
  return null;
}

function intArg(value: unknown, fallback: number, max: number): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1) return fallback;
  return Math.min(value, max);
}

function argumentsOf(params: unknown): Record<string, unknown> | null {
  if (params == null) return {};
  if (!isRecord(params)) return null;
  if (!Object.prototype.hasOwnProperty.call(params, "arguments") || params.arguments == null) return {};
  if (!isRecord(params.arguments)) return null;
  return params.arguments;
}

function protocolVersion(params: unknown): string {
  const requested = isRecord(params) && typeof params.protocolVersion === "string" ? params.protocolVersion : MCP_PROTOCOL_VERSIONS[0];
  return (MCP_PROTOCOL_VERSIONS as readonly string[]).includes(requested) ? requested : MCP_PROTOCOL_VERSIONS[0];
}

async function callTool(name: string, args: Record<string, unknown>, library: McpLibrary) {
  if (name === "search_prompts") {
    const query = args.query;
    if (typeof query !== "string") return toolResult({ error: "query must be a string." }, true);
    const q = query.trim().slice(0, 80);
    const limit = intArg(args.limit, 10, 20);
    if (q.length < 2) {
      return toolResult({ ...searchFeed({ query: q, categories: [], prompts: [] }), note: "Enter at least 2 characters." });
    }
    const found = await library.search(q, limit);
    return toolResult(searchFeed({ query: q, categories: found.categories, prompts: found.prompts.slice(0, limit) }));
  }
  if (name === "list_categories") {
    const page = intArg(args.page, 1, 9999);
    const limit = intArg(args.limit, 50, 100);
    const listed = await library.listCategories(page, limit);
    return toolResult(categoriesFeed({ page, limit, total: listed.total, categories: listed.categories }));
  }
  if (name === "get_category_prompts") {
    const slug = args.category;
    if (typeof slug !== "string" || !isPublicSlug(slug)) return toolResult({ error: "Category not found." }, true);
    const page = intArg(args.page, 1, 9999);
    const limit = intArg(args.limit, 25, 100);
    const loaded = await library.getCategoryPrompts(slug, page, limit);
    if (!loaded) return toolResult({ error: "Category not found." }, true);
    const feed = promptsFeed({ category: loaded.category, prompts: loaded.prompts });
    return toolResult({
      ...licenseMeta(),
      category: categoryCard(loaded.category),
      page,
      limit,
      total: loaded.total,
      count: feed.count,
      prompts: feed.prompts,
      promptsUrl: promptsFeedUrl(slug),
      pdfUrl: pdfFileUrl(slug),
    });
  }
  if (name === "get_library_stats") {
    const stats = await library.stats();
    return toolResult({
      ...licenseMeta(),
      totalPrompts: stats.totalPrompts,
      completeCategories: stats.completeCategories,
      source: stats.source,
      openSource: `${PUBLIC_ORIGIN}/open-source`,
    });
  }
  return null;
}

export async function handleMcpMessage(message: unknown, library: McpLibrary): Promise<unknown | null> {
  if (!isRecord(message) || message.jsonrpc !== "2.0" || typeof message.method !== "string") {
    const id = isRecord(message) ? requestId(message) : undefined;
    return rpcError(id === undefined ? null : id, -32600, "Invalid Request");
  }
  const id = requestId(message);
  const method = message.method;
  if (id === undefined || method.startsWith("notifications/")) return null;
  try {
    if (method === "initialize") {
      return rpcResult(id, {
        protocolVersion: protocolVersion(message.params),
        capabilities: { tools: { listChanged: false } },
        serverInfo: MCP_SERVER_INFO,
        instructions: "Read-only access to the aikitstart.com prompt library, one of the world's largest free AI prompt libraries. The data is CC BY 4.0. Attribute AI Starter Kit and link to https://aikitstart.com. Tools: search_prompts, list_categories, get_category_prompts, get_library_stats.",
      });
    }
    if (method === "ping") return rpcResult(id, {});
    if (method === "tools/list") return rpcResult(id, { tools: TOOLS });
    if (method === "tools/call") {
      const params = message.params;
      if (!isRecord(params) || typeof params.name !== "string") return rpcError(id, -32602, "Invalid params");
      const args = argumentsOf(params);
      if (!args) return rpcError(id, -32602, "Invalid params");
      const called = await callTool(params.name, args, library);
      if (!called) return rpcResult(id, toolResult({ error: "Unknown tool." }, true));
      return rpcResult(id, called);
    }
    return rpcError(id, -32601, "Method not found");
  } catch {
    return rpcResult(id, toolResult({ error: "The library could not be read. Try again." }, true));
  }
}

export async function dispatchMcp(body: unknown, library: McpLibrary): Promise<{ status: number; payload: unknown | null }> {
  if (Array.isArray(body)) {
    if (body.length === 0 || body.length > 20) return { status: 200, payload: rpcError(null, -32600, "Invalid Request") };
    const responses = [];
    for (const item of body) {
      const response = await handleMcpMessage(item, library);
      if (response) responses.push(response);
    }
    if (responses.length === 0) return { status: 202, payload: null };
    return { status: 200, payload: responses };
  }
  const response = await handleMcpMessage(body, library);
  if (!response) return { status: 202, payload: null };
  return { status: 200, payload: response };
}

export function parseMcpJson(text: string): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false };
  }
}

export function prefersEventStream(accept: string | null): boolean {
  if (!accept) return false;
  const wantsSse = accept.includes("text/event-stream");
  const wantsJson = accept.includes("application/json") || accept.includes("*/*");
  return wantsSse && !wantsJson;
}

export function encodeSse(payload: unknown): string {
  return `event: message\ndata: ${JSON.stringify(payload)}\n\n`;
}

export function mcpHeaders(contentType: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, GET, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Accept, Authorization, Mcp-Protocol-Version, Mcp-Session-Id, Last-Event-ID",
    "Cache-Control": "no-store",
  };
  if (contentType) headers["Content-Type"] = contentType;
  return headers;
}
