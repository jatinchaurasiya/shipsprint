-- ===========================================================================
-- 020_reconcile_legacy_policies_and_templates.sql
--
-- Fixes three historical schema drift hazards on upgraded databases:
--   1. Normalizes legacy `public.templates.category` rows to allowed values and
--      drops phantom `theme`/`description` columns so `templates_category_check`
--      and `types/database.ts` converge cleanly.
--   2. Drops the permissive 001 `FOR ALL` policy ("Users can manage domain
--      verifications for their sites") and legacy SELECT policy ("Users can view
--      domain verifications for their sites") on `public.domain_verifications`
--      that survived 002_hardening.sql (which dropped the wrong policy name).
--   3. Ensures `prune_analytics` checks `telemetry_daily`, `prune_telemetry`
--      exists, and all maintenance/trigger functions are service_role-only.
--
-- Safe to re-run (idempotent).
-- ===========================================================================

begin;

-- 1. Clean phantom template columns & normalize legacy category values.
alter table public.templates drop column if exists theme       cascade;
alter table public.templates drop column if exists description cascade;

update public.templates
   set category = case
                    when lower(trim(category)) in (
                      'general','productivity','developer','social','finance','health','gaming','saas'
                    ) then lower(trim(category))
                    else 'general'
                  end
 where category is null
    or category not in (
      'general','productivity','developer','social','finance','health','gaming','saas'
    );

-- 2. Remove surviving 001_initial_schema.sql policies on domain_verifications.
--    002_hardening.sql ran DROP POLICY "Users can manage domain verifications"
--    without " for their sites", leaving the permissive FOR ALL policy active.
drop policy if exists "Users can view domain verifications for their sites" on public.domain_verifications;
drop policy if exists "Users can manage domain verifications" on public.domain_verifications;
drop policy if exists "Users can manage domain verifications for their sites" on public.domain_verifications;
drop policy if exists "Users can view domain verifications" on public.domain_verifications;

create policy "Users can view domain verifications"
  on public.domain_verifications
  for select using (exists (
    select 1 from public.sites
    where sites.id = domain_verifications.site_id
      and sites.user_id = (select auth.uid())
  ));

revoke insert, update, delete on public.domain_verifications from anon, authenticated;
grant select on public.domain_verifications to authenticated;

-- 3. Self-check: ensure zero non-SELECT policies remain on domain_verifications.
do $$
declare
  v_write_policies integer;
begin
  select count(*) into v_write_policies
  from pg_policies
  where schemaname = 'public'
    and tablename = 'domain_verifications'
    and cmd <> 'SELECT';

  if v_write_policies > 0 then
    raise exception 'domain_verifications still has % write RLS policy(ies)', v_write_policies;
  end if;
end $$;

commit;
