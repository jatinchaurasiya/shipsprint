-- ===========================================================================
-- 021_webhook_idempotency.sql
--
-- HIGH-4 fix: add atomic webhook-id deduplication and monotonic subscription
-- event timestamps so replayed or out-of-order Dodo webhooks cannot corrupt
-- customer entitlements.
--
-- Safe to re-run (idempotent).
-- ===========================================================================

begin;

alter table public.subscriptions
  add column if not exists last_event_at timestamptz;

alter table public.webhook_events
  add column if not exists webhook_id text;

alter table public.webhook_events
  add column if not exists event_timestamp timestamptz;

create unique index if not exists idx_webhook_events_webhook_id
  on public.webhook_events (webhook_id)
  where webhook_id is not null;

commit;
