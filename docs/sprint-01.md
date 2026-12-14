# Sprint 01 review and release gates

No production changes or paid services authorised. The preview branch is excluded by the Vercel ignore command; confirm project settings honour it before release.

## Cron audit
Two minute schedules mean 86,400 invocations per 30 days. Both route comments already require enabling only during approved loads. Do not change cadence until the owner confirms queue and blob backlog are empty, no processing/retry rows remain, and no import is planned. Then propose a separate approved change removing both schedules while idle, retaining newsletter. Re-enable before the next approved load. Check Neon compute and Vercel usage before/after. No schedule change in this PR because live backlog is unverified.

## Security
Public open API and MCP: 60 requests/minute per client per running instance, bounded memory, 429 and Retry-After. CDN cache hits bypass origin limits. Not distributed; validate trusted proxy IP headers and consider platform-level controls only after cost approval. Configure a dedicated stable IP_HASH_SALT before release; ephemeral fallback is private but resets counters across instances. Review CSP, framing, HSTS and Turnstile compatibility separately. No secrets in logs.

## Health
Production without DB now reports 503; local/preview fallback remains available. Verify production health and prompt source after an approved release.

## Dependencies and CI
CI runs regression tests and a nonblocking npm audit report. Review actual advisory output before approval; do not blindly run npm audit fix. CI status is not a security certification.

## Backup and recovery
Owner must confirm Neon plan, restore history, storage budget, last successful backup, and recovery objectives in dashboard. Before any migration, obtain approved backup/snapshot and rehearse recovery in an isolated nonproduction database only if cost is approved. Never restore over production during testing. Record restore duration and verify counts, schema, search and sample records. No live backup or restore performed.

## Release gates
Review CI, advisory report, branch diff, production configuration, billing, queue state, backup evidence and rollback plan. No merge/deployment until explicit owner approval.
