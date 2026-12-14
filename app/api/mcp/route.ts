import { publicRetryAfter } from "@/lib/public-rate-limit";
import { NextResponse } from "next/server";
import {
  dispatchMcp,
  encodeSse,
  mcpHeaders,
  parseMcpJson,
  prefersEventStream,
  rpcError,
} from "@/lib/mcp";
import { liveMcpLibrary } from "@/lib/open-load";

export const maxDuration = 30;

function respond(accept: string | null, status: number, payload: unknown | null) {
  if (payload == null) return new NextResponse(null, { status, headers: mcpHeaders(null) });
  if (prefersEventStream(accept)) {
    return new NextResponse(encodeSse(payload), {
      status,
      headers: mcpHeaders("text/event-stream; charset=utf-8"),
    });
  }
  return new NextResponse(JSON.stringify(payload), {
    status,
    headers: mcpHeaders("application/json; charset=utf-8"),
  });
}

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: mcpHeaders(null) });
}

export function GET() {
  return new NextResponse(JSON.stringify(rpcError(null, -32000, "Use POST for JSON-RPC.")), {
    status: 405,
    headers: { ...mcpHeaders("application/json; charset=utf-8"), Allow: "POST, OPTIONS" },
  });
}

export function DELETE() {
  return new NextResponse(JSON.stringify(rpcError(null, -32000, "This server does not keep a session.")), {
    status: 405,
    headers: { ...mcpHeaders("application/json; charset=utf-8"), Allow: "POST, OPTIONS" },
  });
}

export async function POST(req: Request) {
  const retry = publicRetryAfter(req, "mcp");
  if (retry) {
    const response = respond(req.headers.get("accept"), 429, rpcError(null, -32000, "Too many requests."));
    response.headers.set("Retry-After", String(retry));
    response.headers.set("Cache-Control", "no-store");
    return response;
  }
  const text = await req.text();
  const parsed = parseMcpJson(text);
  if (!parsed.ok) return respond(req.headers.get("accept"), 400, rpcError(null, -32700, "Parse error"));
  const result = await dispatchMcp(parsed.value, liveMcpLibrary());
  return respond(req.headers.get("accept"), result.status, result.payload);
}
