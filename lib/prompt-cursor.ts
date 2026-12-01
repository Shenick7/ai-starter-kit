// Opaque keyset cursors for prompt listing and search.
// The page treats the string as meaningless. The database query does not use OFFSET.

export type PromptCursor = { k?: number; i?: string; p?: string };

export function encodeCursor(value: PromptCursor): string {
  return Buffer.from(JSON.stringify(value), "utf8").toString("base64url");
}

export function decodeCursor(cursor: string | null | undefined): PromptCursor | null {
  if (!cursor || cursor.length > 300) return null;
  try {
    const parsed = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8")) as unknown;
    if (!parsed || typeof parsed !== "object") return null;
    const rec = parsed as { k?: unknown; i?: unknown; p?: unknown };
    const out: PromptCursor = {};
    if (rec.k !== undefined) {
      if (typeof rec.k !== "number" || !Number.isInteger(rec.k) || rec.k < 0 || rec.k > 2_000_000_000) return null;
      out.k = rec.k;
    }
    if (rec.i !== undefined) {
      if (typeof rec.i !== "string" || !/^[0-9]{1,20}$/.test(rec.i)) return null;
      out.i = rec.i;
    }
    if (rec.p !== undefined) {
      if (typeof rec.p !== "string" || !/^[a-z0-9-]{1,80}$/.test(rec.p)) return null;
      out.p = rec.p;
    }
    if (out.k === undefined && out.i === undefined && out.p === undefined) return null;
    return out;
  } catch {
    return null;
  }
}
