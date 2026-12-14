# Maintenance mode candidate

Owner confirmed bulk ingestion complete and provided dashboard screenshot showing no blobs in aikitstart-ingest on 2026-12-14. Prior read-only SQL queue: 9477 done, 3 failed, zero pending/processing. Failed records retained. Recheck immediately before release and confirm no uploads/in-flight jobs and final stats refresh. This branch removes the two minute schedules, retains weekly newsletter and manual routes, and preserves the preview cancellation guard. No production activation authorized. To resume an approved import, restore /api/cron/blob-enqueue and /api/cron/ingest with schedule "* * * * *" before uploading.

Security gate remains blocked by Zod advisory GHSA-mrhx-c7xc-m3w5. npm registry DNS retry failed (EAI_AGAIN); do not hand-edit integrity or force downgrade Blob. Resolve on npm-enabled checkout and verify npm ci, npm audit and all CI checks before release. No database changes or resource creation.
