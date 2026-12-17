-- Reversible category hide (Mission 10.5M, 16 Dec 2026).
-- Additive only. Null hidden_at = visible. applyPromptSchema also adds
-- these columns, so this file is for applying ahead of a deploy.
alter table prompt_categories add column if not exists hidden_at timestamptz;
alter table prompt_categories add column if not exists hidden_reason text;
create index if not exists prompt_categories_hidden_idx
  on prompt_categories (slug) where hidden_at is not null;

-- Hide a batch (founder approval required; record batch + approval ref):
-- update prompt_categories
-- set hidden_at = now(), hidden_reason = 'mission105 batch-0 <approval-ref>'
-- where slug in ('bike-taxi') and parent_slug is not null;
--
-- Rollback / unhide (restores the category exactly; rows untouched):
-- update prompt_categories set hidden_at = null, hidden_reason = null
-- where slug in ('bike-taxi');
-- Then revalidate prompt-sitemap / prompt-stats tags.
