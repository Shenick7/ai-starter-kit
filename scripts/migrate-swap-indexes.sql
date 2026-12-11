-- Index for deleting one category's LSH bands by prompt_id during a swap.
--
-- MANUAL. Run this yourself against the database you intend to change,
-- with the unpooled URL (DATABASE_URL_UNPOOLED). The app never runs this
-- file. Do not run it from a cron, a build, or an automated migrate step.
--
--   psql "$DATABASE_URL_UNPOOLED" -v ON_ERROR_STOP=1 -f scripts/migrate-swap-indexes.sql
--
-- Why: prompt_lsh_lookup is (band, bucket) only. The category swap retires
-- about 1,025 live prompts and has to drop their ~10,250 prompt_lsh rows.
-- `delete from prompt_lsh where prompt_id = any(...)` with no index on
-- prompt_id sequential-scans the whole LSH table (tens of millions of
-- rows). That statement exceeds statement_timeout, the swap transaction
-- rolls back, and the category stays on its old live set.
--
-- The swap code deletes through prompt_lsh_lookup (band, bucket) in chunks
-- until this index is valid, then switches to the prompt_id index. A retry
-- of a staged run does not have to wait for this build to finish. Apply
-- the index anyway so a prompt_id delete cannot sequential-scan again.
--
-- Idempotent. CREATE INDEX CONCURRENTLY cannot run inside a transaction
-- block: run the file with psql -f (autocommit), not inside BEGIN/COMMIT.
-- If a previous CONCURRENTLY build left this index INVALID, drop it and
-- run this file again:
--
--   drop index concurrently if exists prompt_lsh_prompt_id_idx;

create index concurrently if not exists prompt_lsh_prompt_id_idx
  on prompt_lsh (prompt_id);
