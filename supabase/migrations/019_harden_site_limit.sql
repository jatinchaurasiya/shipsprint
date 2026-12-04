-- ===========================================================================
-- 019_harden_site_limit.sql
--
-- H6 fix: the site-limit trigger had a TOCTOU race and a null-profile bypass.
--
-- Original function (supabase/schema.sql, pre-019):
--
--   select pl.site_limit into v_limit ... where pr.id = new.user_id;
--   if v_limit is null then return new; end if;   -- fail OPEN
--   select count(*) into v_count ...;
--   if v_count >= v_limit then raise ... end if;  -- race: no serialization
--
-- Two defects:
--
--   1. Concurrent inserts both read count < limit and both commit, so a Free
--      user can create any number of sites by firing parallel requests. This
--      breaks the core "second app = upgrade" conversion mechanic.
--
--   2. If the profile row is missing, v_limit is NULL and the trigger lets the
--      row through. Direct PostgREST writes could exploit this (the anon key is
--      public). Entitlements must fail closed.
--
-- Fix:
--
--   * `pg_advisory_xact_lock(hashtext(new.user_id::text))` serializes inserts
--     per user for the duration of the inserting transaction. The waiting
--     trigger's `select count(*)` runs as a new statement in a VOLATILE
--     function, so it takes a fresh snapshot and sees rows committed while it
--     waited. Verified on PostgreSQL 16: with limit=1, two concurrent inserts
--     produce exactly one row; the second raises "Site limit reached".
--
--   * Missing profile now raises check_violation instead of silently allowing
--     the insert. Signup always creates the profile in the same transaction as
--     the auth user (handle_new_user trigger), so a real user cannot hit this.
--
-- The app-level check in app/api/sites/route.ts stays as a friendly error;
-- this trigger is the authoritative control and also covers direct PostgREST
-- and SQL writes.
--
-- This migration is idempotent and safe to re-run.
-- ===========================================================================

create or replace function public.enforce_site_limit()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_limit integer;
  v_count integer;
begin
  -- Serialize concurrent inserts for this user. The lock is transaction-scoped
  -- and released on commit/rollback, so it cannot leak across requests.
  perform pg_advisory_xact_lock(hashtext(new.user_id::text));

  select pl.site_limit
    into v_limit
  from public.profiles pr
  join public.plans pl on pl.id = pr.plan_id
  where pr.id = new.user_id;

  -- Fail closed: no profile means no verified entitlement.
  if v_limit is null then
    raise exception 'Profile not found for user'
      using errcode = 'check_violation';
  end if;

  select count(*)
    into v_count
  from public.sites s
  where s.user_id = new.user_id;

  if v_count >= v_limit then
    raise exception 'Site limit reached. Upgrade your plan to create more landing pages.'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_site_limit on public.sites;
create trigger trg_enforce_site_limit
  before insert on public.sites
  for each row execute function public.enforce_site_limit();

-- Trigger functions are internal; clients have no reason to call them via RPC.
revoke execute on function public.enforce_site_limit() from public, anon, authenticated;
grant execute on function public.enforce_site_limit() to service_role;

-- ---------------------------------------------------------------------------
-- Self-verification: fail the migration if the hardening is incomplete.
-- ---------------------------------------------------------------------------
do $$
declare
  v_fn oid := to_regprocedure('public.enforce_site_limit()');
  v_def text;
begin
  if v_fn is null then
    raise exception 'H6: enforce_site_limit() is missing';
  end if;

  if not exists (
    select 1
    from pg_trigger
    where tgname = 'trg_enforce_site_limit'
      and tgrelid = 'public.sites'::regclass
      and not tgisinternal
  ) then
    raise exception 'H6: trg_enforce_site_limit is missing';
  end if;

  if not exists (
    select 1 from pg_proc where oid = v_fn and prosecdef
  ) then
    raise exception 'H6: enforce_site_limit() must be SECURITY DEFINER';
  end if;

  if not exists (
    select 1 from pg_proc where oid = v_fn and proconfig::text like '%search_path%'
  ) then
    raise exception 'H6: enforce_site_limit() search_path is not pinned';
  end if;

  v_def := pg_get_functiondef(v_fn);
  if v_def not like '%pg_advisory_xact_lock%' then
    raise exception 'H6: enforce_site_limit() does not serialize concurrent inserts';
  end if;
  if v_def not like '%Profile not found for user%' then
    raise exception 'H6: enforce_site_limit() still fails open on a missing profile';
  end if;
  if v_def like '%return new;%-- No profile%' then
    raise exception 'H6: enforce_site_limit() still contains the fail-open branch';
  end if;
end;
$$;

-- Refresh PostgREST's schema cache so the new trigger is active immediately.
notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------------
-- Post-apply verification (run manually after the migration):
--
--   -- 1. Missing profile must be rejected:
--   insert into public.sites (user_id, slug)
--   values ('00000000-0000-0000-0000-000000000000', 'h6-no-profile');
--   -- -> ERROR: Profile not found for user
--
--   -- 2. Concurrent inserts must respect the limit. With a Free user who
--   --    already has 0 sites, fire two inserts from two sessions at once:
--   --    exactly one succeeds, the other raises "Site limit reached."
--
--   -- 3. Normal single insert still works:
--   insert into public.sites (user_id, slug) values ('<your-uid>', 'h6-ok');
--
--   -- 4. Trigger present:
--   select tgname from pg_trigger
--   where tgrelid = 'public.sites'::regclass and not tgisinternal;
--   -- expected: trg_enforce_site_limit (plus the other guards)
-- ---------------------------------------------------------------------------
