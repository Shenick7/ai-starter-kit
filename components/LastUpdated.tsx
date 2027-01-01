import { datetimeAttr, formatFreshnessDate } from "@/lib/freshness";

/** Visible last-updated line. Renders nothing when the timestamp is missing. */
export default function LastUpdated({
  at,
  label = "Last updated",
}: {
  at: Date | string | null | undefined;
  label?: string;
}) {
  const formatted = formatFreshnessDate(at);
  const iso = datetimeAttr(at);
  if (!formatted || !iso) return null;
  return (
    <p className="muted freshness">
      {label}: <time dateTime={iso}>{formatted}</time>
    </p>
  );
}
