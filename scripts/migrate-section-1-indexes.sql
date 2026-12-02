-- Section 1 migration, stage 3: unique indexes (run AFTER the backfill).
-- CREATE INDEX CONCURRENTLY cannot run inside a transaction block; each
-- statement runs in its own transaction (see scripts/run-migration.ts).
-- If the backfill found exact duplicates, prompts_content_hash_uq will fail
-- to build; retire those duplicates (publishing brief section G) and
-- re-run this stage. Safe to run more than once (IF NOT EXISTS).

create unique index concurrently if not exists prompts_content_hash_uq on prompts (content_hash);
create unique index concurrently if not exists prompts_skeleton_hash_uq on prompts (skeleton_hash) where not retired;
create index concurrently if not exists prompt_lsh_lookup on prompt_lsh (band, bucket);
