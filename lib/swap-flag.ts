// SWAP_ENABLED gates the replacement swap and the free re-pick.
// Unset, empty, "0", and "false" are off. With the flag off, normal ingest
// (a queue row whose `rows` value is a JSON array) follows the same path it
// did before this flag existed. A replace envelope is not a JSON array, so
// the drain can see it without a new column on ingest_queue.

export type ReplacePayload = {
  mode: "replace";
  replace_run_id: string;
  rows: unknown[];
};

export function swapEnabled(): boolean {
  const value = (process.env.SWAP_ENABLED || "").trim().toLowerCase();
  return value === "1" || value === "true" || value === "on" || value === "yes";
}

export function isReplacePayload(value: unknown): value is ReplacePayload {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const rec = value as Record<string, unknown>;
  return rec.mode === "replace" && typeof rec.replace_run_id === "string" && Array.isArray(rec.rows);
}

// How the drain should treat one queue payload.
// "process" is the historical processBatch path.
// "replace" stages a replacement (flag on).
// "defer" puts a replace payload back (flag off) without touching prompts.
export type QueueRoute = "process" | "replace" | "defer";

export function queueRoute(rows: unknown, enabled?: boolean): QueueRoute {
  if (!isReplacePayload(rows)) return "process";
  return (enabled ?? swapEnabled()) ? "replace" : "defer";
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Read the optional envelope mode. Absent means a normal ingest batch.
// A present mode other than "replace" is rejected so a typo cannot fall
// through into prompts.
export function readBatchMode(rec: Record<string, unknown>): { mode: "ingest" | "replace"; replaceRunId: string | null } {
  const mode = rec.mode;
  if (mode == null || mode === "" || mode === "ingest") return { mode: "ingest", replaceRunId: null };
  if (mode !== "replace") {
    throw new Error("blob-batch-invalid: mode must be \"replace\" when set");
  }
  const replaceRunId = typeof rec.replace_run_id === "string" ? rec.replace_run_id.trim() : "";
  if (!UUID_RE.test(replaceRunId)) {
    throw new Error("blob-batch-invalid: replace_run_id must be a UUID");
  }
  return { mode: "replace", replaceRunId };
}
