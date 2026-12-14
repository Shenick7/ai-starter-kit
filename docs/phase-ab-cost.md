# Phase A/B — idle ingestion release checklist

2026-12-14: production SQL queue has 9477 done, 3 failed, no pending or processing. Two failures were statement timeouts; one boolean-array cast. Current replacement source already uses numeric flags. Do not retry or delete failures. EXPLAIN without ANALYZE shows retired count uses prompts_retired_idx index-only scan; active count uses parallel sequential scan. Existing retired count has 5s timeout and one-hour Next cache including null failures. Keep exact semantics and index; no redundant index or speculative change.

Stats refresh adds a freshness predicate while preserving conflict guard and missing-row initialization. Test checks SQL shape and return values; actual planner improvement is not yet benchmarked.

docs/vercel.idle.example.json is a candidate configuration, NOT active. Before copying its cron list into vercel.json, confirm both ingest/ and replacements/ prefixes in private Blob store, no uploads planned, no in-flight jobs, and final stats refresh completed. Parked replacement files require explicit owner disposition. Connector has no read-only object listing capability; do not invoke enqueue endpoint to inspect because it deletes blobs. Preserve newsletter and ignore command. Re-enable both minute schedules before next approved import. No production changes authorised. Existing dependency gate remains blocking.
