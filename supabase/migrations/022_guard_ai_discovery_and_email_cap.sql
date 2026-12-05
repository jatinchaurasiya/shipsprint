-- ===========================================================================
-- 022_guard_ai_discovery_and_email_cap.sql
--
-- Hardens two database entitlement/limit triggers:
--   1. Adds `guard_ai_discovery_plan()` (`trg_guard_ai_discovery_plan`) so
--      non-Pro authenticated clients cannot enable or mutate AI Discovery
--      columns directly via PostgREST.
--   2. Hardens `enforce_free_email_capture_cap()` with a pinned
--      `search_path = public, pg_temp` and `pg_advisory_xact_lock(hashtext(new.site_id::text))`
--      so concurrent inserts at subscriber #100 cannot race past the cap.
--
-- Safe to re-run (idempotent).
-- ===========================================================================

begin;

create or replace function public.enforce_free_email_capture_cap()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_is_free boolean;
  v_count   integer;
begin
  perform pg_advisory_xact_lock(hashtext(new.site_id::text));

  select (p.id = 'free') into v_is_free
  from public.sites s
  join public.profiles pr on pr.id = s.user_id
  join public.plans p on p.id = pr.plan_id
  where s.id = new.site_id;

  if v_is_free is not true then
    return new;
  end if;

  select count(*) into v_count
  from public.site_subscribers
  where site_id = new.site_id;

  if v_count >= 100 then
    raise exception 'free plan email capture limit reached (100 subscribers)'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

create or replace function public.guard_ai_discovery_plan()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_has_ai  boolean;
  v_changed boolean;
begin
  if tg_op = 'INSERT' then
    v_changed :=
      coalesce(new.ai_discovery_enabled, false)
      or coalesce(new.llms_txt_enabled, false)
      or coalesce(new.ai_training_crawling_enabled, false)
      or (new.ai_search_crawling_enabled is false)
      or new.ai_category is not null
      or new.ai_target_audience is not null
      or new.ai_summary is not null
      or new.ai_score is not null
      or new.ai_last_scan is not null
      or (new.ai_check_results is not null and new.ai_check_results <> '{}'::jsonb);
  else
    v_changed :=
      (new.ai_discovery_enabled is distinct from old.ai_discovery_enabled)
      or (new.llms_txt_enabled is distinct from old.llms_txt_enabled)
      or (new.ai_search_crawling_enabled is distinct from old.ai_search_crawling_enabled)
      or (new.ai_training_crawling_enabled is distinct from old.ai_training_crawling_enabled)
      or (new.ai_category is distinct from old.ai_category)
      or (new.ai_target_audience is distinct from old.ai_target_audience)
      or (new.ai_summary is distinct from old.ai_summary)
      or (new.ai_score is distinct from old.ai_score)
      or (new.ai_last_scan is distinct from old.ai_last_scan)
      or (new.ai_check_results is distinct from old.ai_check_results);
  end if;

  if not v_changed then
    return new;
  end if;

  select pl.has_ai_discovery
    into v_has_ai
  from public.profiles pr
  join public.plans pl on pl.id = pr.plan_id
  where pr.id = new.user_id;

  if coalesce(v_has_ai, false) = false then
    raise exception 'AI Search & LLM Discoverability requires the Pro plan'
      using errcode = 'insufficient_privilege';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_ai_discovery_plan on public.sites;
create trigger trg_guard_ai_discovery_plan
  before insert or update of
    ai_discovery_enabled,
    ai_search_crawling_enabled,
    ai_training_crawling_enabled,
    llms_txt_enabled,
    ai_category,
    ai_target_audience,
    ai_summary,
    ai_score,
    ai_last_scan,
    ai_check_results
  on public.sites
  for each row execute function public.guard_ai_discovery_plan();

revoke execute on function public.enforce_free_email_capture_cap() from public, anon, authenticated;
revoke execute on function public.guard_ai_discovery_plan() from public, anon, authenticated;
grant execute on function public.enforce_free_email_capture_cap() to service_role;
grant execute on function public.guard_ai_discovery_plan() to service_role;

commit;
