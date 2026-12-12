-- Retired-prompt count index.
--
-- NOT run by the app or by CI. Run once, after Shenick's OK, by the manual
-- "Migrate retired index" workflow (or by hand against the UNPOOLED Neon URL
-- in psql autocommit). Do not wrap this file in BEGIN: CREATE INDEX
-- CONCURRENTLY cannot run inside a transaction.
--
--   psql "$DATABASE_URL_UNPOOLED" -v ON_ERROR_STOP=1 -f scripts/migrate-retired-index.sql
--
-- Why: /largest-ai-prompt-library reads `select count(*) from prompts where
-- retired` (countRetiredPrompts). There is no index on `retired`, so the
-- count scans all ~7M prompts and hits its 5s statement_timeout (14 timeouts
-- in 24h on 12 Dec 2026, a slow page load each time). A partial index holds
-- only the retired rows, so the count becomes a small index-only scan.
--
-- CONCURRENTLY: writes and imports keep running while it builds.
-- Safe to re-run: IF NOT EXISTS. If a previous concurrent build failed, it
-- left an INVALID index that IF NOT EXISTS would skip, so drop it first.

do $$
begin
  if exists (
    select 1 from pg_index i join pg_class c on c.oid = i.indexrelid
    where c.relname = 'prompts_retired_idx' and not i.indisvalid
  ) then
    execute 'drop index if exists prompts_retired_idx';
  end if;
end $$;

create index concurrently if not exists prompts_retired_idx on prompts (id) where retired;

analyze prompts;

select c.relname as index_name, i.indisvalid as valid
from pg_index i join pg_class c on c.oid = i.indexrelid
where c.relname = 'prompts_retired_idx';
