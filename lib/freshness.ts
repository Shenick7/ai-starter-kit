// Honest freshness dates. A missing or unparseable timestamp stays hidden
// instead of being replaced with "today" or another invented date.

const IST = "Asia/Kolkata";

export function parseTimestamp(value: Date | string | null | undefined): Date | null {
  if (value == null || value === "") return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function isoTimestamp(value: Date | string | null | undefined): string | null {
  const date = parseTimestamp(value);
  return date ? date.toISOString() : null;
}

/** Day-month-year in India time, matching the rest of the site's visible dates. */
export function formatFreshnessDate(value: Date | string | null | undefined): string | null {
  const date = parseTimestamp(value);
  if (!date) return null;
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: IST });
}

export function datetimeAttr(value: Date | string | null | undefined): string | null {
  const date = parseTimestamp(value);
  if (!date) return null;
  // Date-only guide stamps stay date-only so the visible day does not shift.
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  return date.toISOString();
}
