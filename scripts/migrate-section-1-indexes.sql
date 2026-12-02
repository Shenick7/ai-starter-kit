-- Section 1 migration, stage 4: unique indexes (run AFTER the backfill and
-- the retire stage). CREATE INDEX CONCURRENTLY cannot run inside a
-- transaction block; each statement runs in its own transaction
-- (see scripts/run-migration.ts). If duplicates remain, the unique indexes
-- will fail to build; run the retire stage (scripts/retire-duplicates.ts,
-- brief section 3) and re-run this stage. Safe to run more than once
-- (IF NOT EXISTS). The runner also drops any INVALID index first and
-- verifies indisvalid afterwards.

create unique index concurrently if not exists prompts_content_hash_uq on prompts (content_hash);
create unique index concurrently if not exists prompts_skeleton_hash_uq on prompts (skeleton_hash) where not retired;
create index concurrently if not exists prompt_lsh_lookup on prompt_lsh (band, bucket);
