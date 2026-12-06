-- Category requests ("You ask for it, you get it", Issue #15).
-- NOT YET APPLIED — run once after merge via the generic check-queue
-- workflow on main, readonly=false:
--   gh workflow run check-queue.yml --ref main -f label=migrate-category-requests -f sql="$(cat scripts/migrate-category-requests.sql)" -f readonly=false
-- Additive only: creates one new table, touches nothing existing.
create table if not exists category_requests (
  id serial primary key,
  topic text not null,
  slug text not null,
  status text not null default 'new' check (status in ('new', 'approved', 'in_progress', 'done', 'rejected')),
  source text,
  ip_hash text,
  created_at timestamptz not null default now()
);
create index if not exists category_requests_status_created_idx on category_requests (status, created_at);
create index if not exists category_requests_topic_lower_idx on category_requests (lower(topic));
