import { JSON_CACHE_CONTROL, licenseMeta } from "./open-license";

export function openCorsHeaders(methods: string): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": methods,
    "Access-Control-Allow-Headers": "Content-Type, Accept, Authorization, Mcp-Protocol-Version, Mcp-Session-Id, Last-Event-ID",
  };
}

export function cachedJsonHeaders(cacheControl: string, methods = "GET, OPTIONS"): Record<string, string> {
  return {
    "Content-Type": "application/json; charset=utf-8",
    ...openCorsHeaders(methods),
    "Cache-Control": cacheControl,
    "CDN-Cache-Control": cacheControl,
    "Vercel-CDN-Cache-Control": cacheControl,
  };
}

export function openErrorBody(error: string) {
  return { ...licenseMeta(), error };
}

export function openErrorHeaders(methods = "GET, OPTIONS"): Record<string, string> {
  return {
    "Content-Type": "application/json; charset=utf-8",
    ...openCorsHeaders(methods),
    "Cache-Control": "no-store",
  };
}

export const OPEN_JSON_CACHE = JSON_CACHE_CONTROL;
