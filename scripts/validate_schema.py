#!/usr/bin/env python3
"""
Validate supabase/schema.sql without a live database.

`CREATE TABLE IF NOT EXISTS` is only *partially* idempotent: if the table
exists, Postgres skips the statement including its column list. The first
version of schema.sql therefore failed against a database where `plans`
already existed, with:

    ERROR: 42703: column "tagline" of relation "plans" does not exist

This script parses the file with pglast (a real PostgreSQL parser) so syntax
errors are caught locally instead of in the Supabase SQL editor, and asserts
the convergence properties that make the script safe to re-run.

Usage:  python scripts/validate_schema.py
Exit code 0 = valid, 1 = problems found.
"""

import re
import sys
from pathlib import Path

try:
    from pglast import ast, parse_sql
    from pglast.ast import CreateFunctionStmt
    from pglast.stream import RawStream
except ImportError:  # pragma: no cover
    print("pglast is not installed. Run: pip install pglast")
    sys.exit(2)

ROOT = Path(__file__).resolve().parent.parent
SCHEMA = ROOT / "supabase" / "schema.sql"
MIGRATIONS_DIR = ROOT / "supabase" / "migrations"


def read_migrations() -> str:
    """All migration files concatenated, oldest first."""
    if not MIGRATIONS_DIR.is_dir():
        return ""
    return "\n".join(
        path.read_text(encoding="utf-8")
        for path in sorted(MIGRATIONS_DIR.glob("*.sql"))
    )

GREEN, RED, YELLOW, CYAN, BOLD, RESET = (
    "\033[32m", "\033[31m", "\033[33m", "\033[36m", "\033[1m", "\033[39m"
)

problems: list[str] = []
notes: list[str] = []


def head(text: str) -> None:
    print(f"\n{BOLD}{text}{RESET}")


def ok(text: str) -> None:
    print(f"  {GREEN}ok{RESET}   {text}")


def bad(text: str) -> None:
    print(f"  {RED}FAIL{RESET} {text}")
    problems.append(text)


def warn(text: str) -> None:
    print(f"  {YELLOW}warn{RESET} {text}")
    notes.append(text)


def info(text: str) -> None:
    print(f"  {CYAN}info{RESET} {text}")


# ---------------------------------------------------------------------------
# 1. Parse
# ---------------------------------------------------------------------------
head("1. Syntax")

if not SCHEMA.exists():
    bad(f"{SCHEMA} not found")
    sys.exit(1)

sql = SCHEMA.read_text(encoding="utf-8")
migrations_sql = read_migrations()
info(f"{len(sql.splitlines())} lines")

# pglast cannot parse psql meta-commands, so strip them.
stripped = re.sub(r"\\copy\b.*", "", sql)

try:
    statements = parse_sql(stripped)
    ok(f"parses as PostgreSQL ({len(statements)} statements)")
except Exception as exc:  # noqa: BLE001
    bad(f"parse error: {exc}")
    sys.exit(1)

# ---------------------------------------------------------------------------
# 2. Convergence: every table gets ADD COLUMN IF NOT EXISTS for each column
#    declared in its CREATE TABLE.
# ---------------------------------------------------------------------------
head("2. Convergence (why the script is safe to re-run)")

create_tables = re.findall(
    r"create\s+table\s+if\s+not\s+exists\s+([\w.]+)\s*\((.*?)\n\);",
    sql,
    re.IGNORECASE | re.DOTALL,
)
info(f"{len(create_tables)} create-table-if-not-exists statements")

for table, body in create_tables:
    # Top-level column definitions only, one per line, not constraint lines.
    columns = []
    for raw in body.split("\n"):
        line = raw.strip().rstrip(",")
        if not line:
            continue
        # Skip table-level constraints.
        if re.match(
            r"^(constraint|primary\s+key|unique|check|foreign\s+key)\b", line, re.IGNORECASE
        ):
            continue
        match = re.match(r"^(\w+)\s+\S", line)
        if match:
            columns.append((match.group(1), line))

    if not columns:
        warn(f"{table}: could not parse any columns")
        continue

    section = sql.split(f"create table if not exists {table}", 1)[-1]

    # A column is only *convergable* if it can be added to a table that already
    # exists. A NOT NULL column with no default cannot: Postgres rejects it
    # against existing rows. Those are covered by the CREATE TABLE guard
    # instead, because a table missing its primary key was never created.
    addable, identity = [], []
    for column, line in columns:
        not_null = bool(re.search(r"\bnot\s+null\b", line, re.IGNORECASE))
        has_default = bool(re.search(r"\bdefault\b", line, re.IGNORECASE))
        is_key = bool(re.search(r"\bprimary\s+key\b", line, re.IGNORECASE))
        if is_key or (not_null and not has_default):
            identity.append(column)
        else:
            addable.append(column)

    missing = []
    for column in addable:
        pattern = (
            rf"alter\s+table\s+{re.escape(table)}\s+"
            rf"add\s+column\s+if\s+not\s+exists\s+{re.escape(column)}\b"
        )
        if not re.search(pattern, section, re.IGNORECASE):
            missing.append(column)

    if missing:
        bad(
            f"{table}: {len(missing)} addable column(s) missing "
            f"'ADD COLUMN IF NOT EXISTS' -> {', '.join(missing)}"
        )
    else:
        detail = f"{len(addable)} addable columns converge"
        if identity:
            detail += f" ({len(identity)} key column(s) covered by the CREATE guard)"
        ok(f"{table}: {detail}")


# ---------------------------------------------------------------------------
# 3. Data migration runs before constraints
# ---------------------------------------------------------------------------
head("3. Ordering (data migration must precede CHECK constraints)")

def section_index(pattern: str) -> int:
    # re.MULTILINE is required: without it `^` anchors to the start of the file
    # rather than the start of a line, so every section header misses.
    match = re.search(pattern, sql, re.IGNORECASE | re.MULTILINE)
    return match.start() if match else -1

migrate_idx = section_index(r"^--\s*12\.\s*DATA MIGRATION")
constraint_idx = section_index(r"^--\s*13\.\s*CONSTRAINTS")

if migrate_idx == -1 or constraint_idx == -1:
    bad("could not locate the DATA MIGRATION or CONSTRAINTS section")
elif migrate_idx > constraint_idx:
    bad("CONSTRAINTS section appears before DATA MIGRATION")
else:
    ok("data migration precedes constraints")

# Each status vocabulary rename must be present.
renames = {
    "'pending'  then 'pending_dns'": r"when\s+'pending'\s+then\s+'pending_dns'",
    "'verified' then 'active'": r"when\s+'verified'\s+then\s+'active'",
    "ssl_status 'pending_validation'": r"set\s+ssl_status\s*=\s*'pending'",
    "site status fallback": r"set\s+status\s*=\s*'draft'",
    "subscription status fallback": r"set\s+status\s*=\s*'expired'",
    "event_type fallback": r"set\s+event_type\s*=\s*'page_view'",
    "plan_id fallback": r"set\s+plan_id\s*=\s*'free'",
    "site_limit floor": r"set\s+site_limit\s*=\s*1",
    "template category fallback": r"update\s+public\.templates\s+set\s+category",
}
for label, pattern in renames.items():
    if re.search(pattern, sql, re.IGNORECASE):
        ok(f"migrates {label}")
    else:
        bad(f"no migration for {label}; an existing CHECK may reject old values")

# ---------------------------------------------------------------------------
# 4. The constraints that were actually missing
# ---------------------------------------------------------------------------
head("4. Required constraints and indexes")

required = [
    ("unique index on domain_verifications(site_id)",
     r"create\s+unique\s+index\s+if\s+not\s+exists\s+idx_domain_verifications_site\s+on\s+public\.domain_verifications\s*\(\s*site_id\s*\)"),
    ("unique index on products(dodo_product_id)",
     r"create\s+unique\s+index\s+if\s+not\s+exists\s+idx_products_dodo_id"),
    ("unique index on profiles(dodo_customer_id)",
     r"create\s+unique\s+index\s+if\s+not\s+exists\s+idx_profiles_dodo_customer"),
    ("index on sites(user_id, created_at)",
     r"idx_sites_user_created"),
    ("index on subscriptions(user_id)",
     r"idx_subscriptions_user"),
    ("expiry index on subscriptions(current_period_end)",
     r"idx_subscriptions_expiring"),
    ("site-limit trigger", r"create\s+trigger\s+trg_enforce_site_limit"),
    ("reserved-slug trigger", r"create\s+trigger\s+trg_reject_reserved_slug"),
    ("handle_new_user search_path pinned",
     r"handle_new_user\(\).*?security\s+definer\s+set\s+search_path"),
    ("enforce_site_limit search_path pinned",
     r"enforce_site_limit\(\).*?security\s+definer\s+set\s+search_path"),
    ("sites.status CHECK", r"sites_status_check"),
    ("sites.content size CHECK", r"sites_content_size_check"),
    ("sites.slug format CHECK", r"sites_slug_format_check"),
    ("analytics_events.event_type CHECK", r"analytics_events_type_check"),
    ("plans.site_limit > 0 CHECK", r"plans_site_limit_check"),
    ("3 RLS policies use (select auth.uid())",
     r"\(select\s+auth\.uid\(\)\)"),
]
for label, pattern in required:
    if re.search(pattern, sql, re.IGNORECASE | re.DOTALL):
        ok(label)
    else:
        bad(f"missing: {label}")

# ---------------------------------------------------------------------------
# 5. Plan / product split
# ---------------------------------------------------------------------------
head("5. Plan and product split (yearly billing)")

tiers = set(re.findall(r"\('(free|basic|pro)',\s*'", sql))
skus = set(re.findall(r"\('([a-z]+_(?:monthly|yearly))',\s*'(?:basic|pro)'", sql))

if tiers == {"free", "basic", "pro"}:
    ok("three plan tiers seeded")
else:
    bad(f"expected tiers free/basic/pro, found {sorted(tiers)}")

expected_skus = {"basic_monthly", "basic_yearly", "pro_monthly", "pro_yearly"}
if skus == expected_skus:
    ok("four product SKUs seeded")
else:
    bad(f"expected {sorted(expected_skus)}, found {sorted(skus)}")

prices = dict(
    re.findall(r"\('(\w+_(?:monthly|yearly))',\s*'(?:basic|pro)',\s*'(?:monthly|yearly)',\s*'[^']*',\s*(\d+)", sql)
)
expected_prices = {
    "basic_monthly": "399",
    "basic_yearly": "3599",
    "pro_monthly": "999",
    "pro_yearly": "9799",
}
if prices == expected_prices:
    ok("prices match the live figures ($3.99 / $35.99 / $9.99 / $97.99)")
else:
    bad(f"price mismatch: expected {expected_prices}, found {prices}")

for sku in expected_skus:
    if re.search(rf"update\s+public\.products\s+set\s+dodo_product_id.*where\s+id\s*=\s*'{sku}'", sql, re.IGNORECASE):
        ok(f"product-id mapping present for {sku}")
    else:
        bad(f"no product-id mapping instruction for {sku}")

# ---------------------------------------------------------------------------
# 6. RLS coverage
# ---------------------------------------------------------------------------
head("6. Row level security")

tables = re.findall(r"'([a-z_]+)'(?=[,\]\s]*loop|,\s*'|\]\s*loop)", sql)
enabling = re.search(r"foreach t in array array\[(.*?)\]", sql, re.DOTALL)
if enabling:
    covered = set(re.findall(r"'(\w+)'", enabling.group(1)))
    expected = {
        "plans", "products", "profiles", "sites", "subscriptions",
        "analytics_events", "domain_verifications", "checkout_intents",
        "webhook_events", "audit_log", "templates", "telemetry_daily",
        "site_subscribers",
    }
    missing = expected - covered
    if missing:
        bad(f"RLS not enabled on: {sorted(missing)}")
    else:
        ok(f"RLS enabled on all {len(expected)} tables")
else:
    bad("could not find the RLS enablement block")

for table, label in [
    ("subscriptions", "entitlements"),
    ("analytics_events", "telemetry"),
    ("domain_verifications", "verification rows"),
    ("checkout_intents", "checkout intents"),
    ("profiles", "plan/entitlement"),
    ("plans", "reference data"),
]:
    if re.search(rf"revoke\s+insert,?\s*update,?\s*delete\s+on\s+public\.{table}\b", sql, re.IGNORECASE) or \
       re.search(rf"revoke\s+insert,?\s*update,?\s*delete\s+on\s+public\.plans,", sql, re.IGNORECASE):
        ok(f"client writes revoked on {table} ({label})")
    else:
        warn(f"no explicit revoke on {table}; verify no INSERT policy grants it")

for legacy_policy in (
    "Users can manage domain verifications for their sites",
    "Users can view domain verifications for their sites",
):
    if re.search(
        rf'drop\s+policy\s+if\s+exists\s+"{re.escape(legacy_policy)}"\s+on\s+public\.domain_verifications',
        sql,
        re.IGNORECASE,
    ):
        ok(f'legacy domain_verifications policy "{legacy_policy}" dropped')
    else:
        bad(f'missing drop policy for legacy domain_verifications policy "{legacy_policy}"')

# ---------------------------------------------------------------------------
# 6b. Profile plan is locked (C1)
# ---------------------------------------------------------------------------
head("6b. Profile plan lock (C1)")

# A table-wide UPDATE grant on profiles for clients is the original hole.
if re.search(
    r"grant\s+[^;]*\bupdate\b[^;]*on\s+public\.profiles\s+to\s+authenticated",
    sql,
    re.IGNORECASE,
):
    bad("authenticated holds a table-wide UPDATE grant on public.profiles (C1)")
else:
    ok("no table-wide UPDATE grant on profiles for authenticated")

if re.search(r"revoke\s+[^;]*\bupdate\b[^;]*on\s+public\.profiles", sql, re.IGNORECASE):
    ok("UPDATE on profiles explicitly revoked from clients")
else:
    bad("no explicit revoke of UPDATE on public.profiles")

if re.search(r"revoke\s+update\s*\([^)]*\)\s+on\s+public\.profiles", sql, re.IGNORECASE):
    ok("column-level UPDATE revoked on profiles")
else:
    bad("no column-level UPDATE revoke on public.profiles")

if re.search(r"revoke\s+select\s+on\s+public\.profiles\s+from\s+anon", sql, re.IGNORECASE):
    ok("anon SELECT on profiles revoked")
else:
    bad("anon still has SELECT on public.profiles")

if re.search(r'create\s+policy\s+"Users can update own profile"', sql, re.IGNORECASE):
    bad("the permissive 'Users can update own profile' policy still exists")
else:
    ok("permissive profiles UPDATE policy removed")

if re.search(r"create\s+or\s+replace\s+function\s+public\.guard_profile_plan\s*\(", sql, re.IGNORECASE):
    ok("guard_profile_plan() defined")
else:
    bad("missing guard_profile_plan()")

if re.search(r"create\s+trigger\s+trg_guard_profile_plan", sql, re.IGNORECASE):
    ok("trg_guard_profile_plan trigger present")
else:
    bad("missing trg_guard_profile_plan trigger")

guard_match = re.search(
    r"create\s+or\s+replace\s+function\s+public\.guard_profile_plan.*?\$;",
    sql,
    re.IGNORECASE | re.DOTALL,
)
if guard_match:
    guard_body = guard_match.group(0)
    if "security definer" in guard_body.lower() and "set search_path" in guard_body.lower():
        ok("guard_profile_plan is SECURITY DEFINER with pinned search_path")
    else:
        bad("guard_profile_plan must be SECURITY DEFINER with a pinned search_path")
    if "current_setting('role'" in guard_body.lower():
        ok("guard tests the effective role (not current_user)")
    else:
        bad("guard must test current_setting('role'); current_user is the definer")
    if "session_user" in guard_body.lower():
        ok("guard also trusts the login role (session_user)")
    else:
        bad("guard must also test session_user; a plain postgres session reports role='none'")
else:
    bad("could not read guard_profile_plan body")

migration_012 = MIGRATIONS_DIR / "012_lock_profile_plan.sql"
if migration_012.exists():
    migration_text = migration_012.read_text(encoding="utf-8")
    if "guard_profile_plan" in migration_text and re.search(r"revoke", migration_text, re.IGNORECASE):
        ok("migration 012_lock_profile_plan.sql carries the C1 fix")
    else:
        bad("migration 012 exists but does not carry the C1 fix")

    if "column_privileges" in migration_text:
        ok("migration also checks column-level UPDATE grants")
    else:
        bad("migration must check information_schema.column_privileges")
else:
    bad("missing supabase/migrations/012_lock_profile_plan.sql")

# ---------------------------------------------------------------------------
# 6c. Analytics maintenance functions are service-role only (C2)
# ---------------------------------------------------------------------------
head("6c. Analytics RPC lock (C2)")

for fn in ("prune_analytics(integer)", "rollup_telemetry(integer)"):
    if re.search(
        rf"revoke\s+execute\s+on\s+function\s+public\.{re.escape(fn)}\s+from\s+public",
        sql,
        re.IGNORECASE,
    ):
        ok(f"{fn} revoked from public")
    else:
        bad(f"{fn}: no revoke execute from public")

    if re.search(
        rf"grant\s+execute\s+on\s+function\s+public\.{re.escape(fn)}\s+to\s+service_role",
        sql,
        re.IGNORECASE,
    ):
        ok(f"{fn} granted to service_role")
    else:
        bad(f"{fn}: service_role cannot execute")

if re.search(
    r"grant\s+execute\s+on\s+function\s+public\.get_platform_metrics\(\)\s+to\s+anon",
    sql,
    re.IGNORECASE,
):
    ok("get_platform_metrics() still callable by anon")
else:
    bad("get_platform_metrics() lost its anon grant")

# Generic: every SECURITY DEFINER function in schema.sql must be locked.
# get_platform_metrics() is the one intentional public function (read-only
# aggregate counts). This catches a future function added without a lock.
unlocked = []
for raw in statements:
    stmt = raw.stmt
    if isinstance(stmt, CreateFunctionStmt):
        name = stmt.funcname[-1].sval if stmt.funcname else "?"
        is_secdef = any(
            o.defname == "security"
            and getattr(getattr(o, "arg", None), "boolval", False)
            for o in stmt.options
        )
        if is_secdef and name != "get_platform_metrics":
            if not re.search(
                rf"revoke\s+execute\s+on\s+function\s+public\.{re.escape(name)}\b",
                sql,
                re.IGNORECASE,
            ):
                unlocked.append(name)

if unlocked:
    bad(f"SECURITY DEFINER function(s) without revoke execute: {sorted(set(unlocked))}")
else:
    ok("every SECURITY DEFINER function is locked (except get_platform_metrics)")

migration_013 = MIGRATIONS_DIR / "013_lock_analytics_functions.sql"
if migration_013.exists():
    migration_013_text = migration_013.read_text(encoding="utf-8")
    if (
        "prune_analytics" in migration_013_text
        and "rollup_telemetry" in migration_013_text
        and "has_function_privilege" in migration_013_text
    ):
        ok("migration 013_lock_analytics_functions.sql carries the C2 fix")
    else:
        bad("migration 013 exists but does not carry the C2 fix")
else:
    bad("missing supabase/migrations/013_lock_analytics_functions.sql")

# ---------------------------------------------------------------------------
# 6d. Custom domains are Pro-only, enforced in the database (H1)
# ---------------------------------------------------------------------------
head("6d. Custom-domain plan lock (H1)")

if re.search(
    r"create\s+or\s+replace\s+function\s+public\.guard_custom_domain\s*\(",
    sql,
    re.IGNORECASE,
):
    ok("guard_custom_domain() defined")
else:
    bad("missing guard_custom_domain()")

if re.search(r"create\s+trigger\s+trg_guard_custom_domain", sql, re.IGNORECASE):
    ok("trg_guard_custom_domain trigger present")
else:
    bad("missing trg_guard_custom_domain trigger")

if re.search(
    r"before\s+insert\s+or\s+update\s+of\s+custom_domain\s+on\s+public\.sites",
    sql,
    re.IGNORECASE | re.DOTALL,
):
    ok("trigger fires on INSERT and UPDATE OF custom_domain")
else:
    bad("trigger must fire on INSERT and UPDATE OF custom_domain")

guard_fn = re.search(
    r"create\s+or\s+replace\s+function\s+public\.guard_custom_domain.*?\$;",
    sql,
    re.IGNORECASE | re.DOTALL,
)
if guard_fn:
    guard_body = guard_fn.group(0)
    for label, needle in (
        ("plan check (has_custom_domain)", "has_custom_domain"),
        ("root-domain hijack check", "app.root_domain"),
        ("hostname format check", "!~"),
        ("security definer", "security definer"),
        ("pinned search_path", "set search_path"),
    ):
        if needle.lower() in guard_body.lower():
            ok(f"guard_custom_domain {label}")
        else:
            bad(f"guard_custom_domain missing {label}")
else:
    bad("could not read guard_custom_domain body")

migration_014 = MIGRATIONS_DIR / "014_lock_custom_domain_plan.sql"
if migration_014.exists():
    migration_014_text = migration_014.read_text(encoding="utf-8")
    if (
        "guard_custom_domain" in migration_014_text
        and "has_custom_domain" in migration_014_text
        and "pg_get_functiondef" in migration_014_text
    ):
        ok("migration 014_lock_custom_domain_plan.sql carries the H1 fix")
    else:
        bad("migration 014 exists but does not carry the H1 fix")
else:
    bad("missing supabase/migrations/014_lock_custom_domain_plan.sql")

# ---------------------------------------------------------------------------
# 6e. Site-limit trigger is race-free and fails closed (H6)
# ---------------------------------------------------------------------------
head("6e. Site-limit trigger hardening (H6)")

site_limit_fn = re.search(
    r"create\s+or\s+replace\s+function\s+public\.enforce_site_limit.*?\$;",
    sql,
    re.IGNORECASE | re.DOTALL,
)
if site_limit_fn:
    body = site_limit_fn.group(0)
    for label, needle in (
        ("security definer", "security definer"),
        ("pinned search_path", "set search_path"),
        ("per-user advisory lock", "pg_advisory_xact_lock"),
        ("fail-closed missing profile", "Profile not found for user"),
    ):
        if needle.lower() in body.lower():
            ok(f"enforce_site_limit {label}")
        else:
            bad(f"enforce_site_limit missing {label}")

    if "No profile yet" in body or re.search(
        r"if\s+v_limit\s+is\s+null\s+then\s+return\s+new", body, re.IGNORECASE
    ):
        bad("enforce_site_limit still fails open on a missing profile")
    else:
        ok("enforce_site_limit fails closed")
else:
    bad("missing enforce_site_limit()")

if re.search(
    r"create\s+trigger\s+trg_enforce_site_limit\s+before\s+insert\s+on\s+public\.sites",
    sql,
    re.IGNORECASE,
):
    ok("trg_enforce_site_limit fires BEFORE INSERT")
else:
    bad("missing trg_enforce_site_limit trigger")

if re.search(
    r"revoke\s+execute\s+on\s+function\s+public\.enforce_site_limit\(\)\s+from\s+public,\s*anon,\s*authenticated",
    sql,
    re.IGNORECASE,
):
    ok("enforce_site_limit() locked from clients")
else:
    bad("enforce_site_limit() must be revoked from public/anon/authenticated")

migration_019 = MIGRATIONS_DIR / "019_harden_site_limit.sql"
if migration_019.exists():
    migration_019_text = migration_019.read_text(encoding="utf-8")
    if (
        "enforce_site_limit" in migration_019_text
        and "pg_advisory_xact_lock" in migration_019_text
        and "Profile not found for user" in migration_019_text
        and "pg_get_functiondef" in migration_019_text
    ):
        ok("migration 019_harden_site_limit.sql carries the H6 fix")
    else:
        bad("migration 019 exists but does not carry the H6 fix")
else:
    bad("missing supabase/migrations/019_harden_site_limit.sql")

# ---------------------------------------------------------------------------
# 7. Foreign keys guarded by column pair, never by constraint name
# ---------------------------------------------------------------------------
head("7. Foreign key guards")

# `create table ... user_id uuid references public.profiles (id)` already makes
# Postgres name that constraint `sites_user_id_fkey`. An idempotent guard of the
# form `if not exists (select 1 from pg_constraint where conname =
# 'sites_user_fkey')` therefore never matches it and appends a SECOND constraint
# for the same column pair. PostgREST then refuses the relationship outright:
#
#   PGRST201: Could not embed because more than one relationship was found
#   for 'sites' and 'profiles'
#
# That is not cosmetic. `/site/[slug]` embedded the owner profile inline, so
# the query errored, the page treated "error" and "no such site" identically, and
# every published landing page answered "Page Not Found" while /api/health kept
# reporting the database healthy.
named_fk_guards = sorted(
    set(re.findall(r"conname\s*=\s*'([a-z0-9_]+_fkey)'", sql, re.IGNORECASE))
)
if named_fk_guards:
    for name in named_fk_guards:
        bad(
            f"foreign key guarded by constraint name '{name}': an inline "
            "`references` clause already creates a constraint for that column, "
            "so this guard adds a duplicate; guard the column pair instead"
        )
else:
    ok("no foreign key guard is keyed by constraint name")

for label, pattern in (
    (
        "sites.user_id -> profiles.id guarded by column pair",
        r"conrelid\s*=\s*'public\.sites'::regclass.{0,400}?confrelid\s*=\s*'public\.profiles'::regclass.{0,400}?attname\s*=\s*'user_id'",
    ),
    (
        "products.plan_id -> plans.id guarded by column pair",
        r"conrelid\s*=\s*'public\.products'::regclass.{0,400}?confrelid\s*=\s*'public\.plans'::regclass.{0,400}?attname\s*=\s*'plan_id'",
    ),
):
    if re.search(pattern, sql, re.IGNORECASE | re.DOTALL):
        ok(label)
    else:
        bad(f"missing: {label}")

# The repair migration must exist, otherwise an already-provisioned database
# keeps the duplicates that this file now refuses to create.
if re.search(
    r"drop\s+constraint", migrations_sql, re.IGNORECASE
) and "duplicate" in migrations_sql.lower():
    ok("a migration exists that drops duplicate foreign keys")
else:
    warn(
        "no migration drops duplicate foreign keys; an existing database will "
        "keep the duplicates this file no longer creates"
    )

# ---------------------------------------------------------------------------
# 8. M4 — production.sql convergence, status check, index predicate, retention
# ---------------------------------------------------------------------------
head("8. M4 convergence and retention")

PRODUCTION = ROOT / "production.sql"
if not PRODUCTION.is_file():
    bad("missing production.sql (schema.sql is the source of truth; keep them in sync)")
    production_sql = ""
else:
    production_sql = PRODUCTION.read_text(encoding="utf-8")
    ok("production.sql present")

# 4a: production.sql must guard FKs by column pair, like schema.sql.
prod_named = sorted(
    set(re.findall(r"conname\s*=\s*'([a-z0-9_]+_fkey)'", production_sql, re.IGNORECASE))
)
if prod_named:
    for name in prod_named:
        bad(
            f"production.sql guards a foreign key by name '{name}': it appends a "
            "duplicate constraint and breaks PostgREST embeds (PGRST201)"
        )
else:
    ok("production.sql guards foreign keys by column pair")

# 4b: the status check must include 'trialing' everywhere it is defined.
migration_002_text = (MIGRATIONS_DIR / "002_hardening.sql").read_text(encoding="utf-8")
for label, text in (
    ("schema.sql", sql),
    ("production.sql", production_sql),
    ("002_hardening.sql", migration_002_text),
):
    match = re.search(
        r"subscriptions_status_check\s+check\s*\(([^)]*)\)", text, re.IGNORECASE | re.DOTALL
    )
    if not match:
        bad(f"{label}: subscriptions_status_check not found")
    elif "trialing" not in match.group(1):
        bad(f"{label}: subscriptions_status_check rejects 'trialing'")
    else:
        ok(f"{label}: subscriptions_status_check accepts 'trialing'")

# 4c: the expiry index predicate must match the webhook query.
for label, text in (("schema.sql", sql), ("production.sql", production_sql)):
    match = re.search(
        r"idx_subscriptions_expiring[\s\S]{0,200}?cancel_at_period_end\s*=\s*(true|false)",
        text,
        re.IGNORECASE,
    )
    if not match:
        bad(f"{label}: idx_subscriptions_expiring predicate not found")
    elif match.group(1).lower() != "true":
        bad(f"{label}: idx_subscriptions_expiring uses cancel_at_period_end = false, but the webhook queries true")
    else:
        ok(f"{label}: idx_subscriptions_expiring matches the webhook query")

# 4d: pruning must require a durable rollup, and telemetry_daily must be prunable
# in BOTH schema.sql and production.sql.
for label, text in (("schema.sql", sql), ("production.sql", production_sql)):
    if re.search(
        r"prune_analytics[\s\S]{0,900}?telemetry_daily", text, re.IGNORECASE
    ):
        ok(f"{label}: prune_analytics requires telemetry_daily")
    else:
        bad(f"{label}: prune_analytics deletes events without requiring a durable telemetry_daily row")

    if re.search(r"function\s+public\.prune_telemetry", text, re.IGNORECASE):
        ok(f"{label}: prune_telemetry exists to bound telemetry_daily growth")
    else:
        bad(f"{label}: missing prune_telemetry: telemetry_daily grows forever")

    if re.search(
        r"revoke\s+execute\s+on\s+function\s+public\.prune_telemetry\(integer\)\s+from\s+public",
        text,
        re.IGNORECASE,
    ) and re.search(
        r"grant\s+execute\s+on\s+function\s+public\.prune_telemetry\(integer\)\s+to\s+service_role",
        text,
        re.IGNORECASE,
    ):
        ok(f"{label}: prune_telemetry locked to service_role")
    else:
        bad(f"{label}: prune_telemetry is missing public revoke or service_role grant")

if "prune_telemetry" in (ROOT / "app" / "api" / "cron" / "maintenance" / "route.ts").read_text(encoding="utf-8"):
    ok("the maintenance cron calls prune_telemetry")
else:
    bad("the maintenance cron does not call prune_telemetry")

# 4e: Full AST & security parity between schema.sql and production.sql (CRIT-2)
def _normalize_fn_ast(stmt: CreateFunctionStmt) -> tuple:
    parts: dict[str, list[str]] = {}
    for opt in stmt.options or ():
        if opt.defname == "as":
            body = "".join(item.sval for item in opt.arg)
            body = re.sub(r"--[^\n]*", "", body)
            body = re.sub(r"\s+", " ", body).strip().lower()
            parts.setdefault("as", []).append(body)
        else:
            raw_opt = re.sub(r"\s+", " ", RawStream()(opt)).strip().lower()
            parts.setdefault(opt.defname, []).append(raw_opt)
    ret = RawStream()(stmt.returnType).lower() if stmt.returnType else ""
    params = tuple(RawStream()(p).lower() for p in (stmt.parameters or ()))
    return (params, ret, tuple(sorted((k, tuple(sorted(v))) for k, v in parts.items())))


def _extract_parity_surface(raw_statements: list) -> dict:
    surface: dict = {
        "tables": {},
        "alters": set(),
        "views": {},
        "indexes": {},
        "triggers": {},
        "policies": {},
        "inserts": {},
        "functions": {},
        "unlocked_secdef": set(),
    }
    for raw in raw_statements:
        st = raw.stmt
        if isinstance(st, ast.CreateStmt):
            surface["tables"][st.relation.relname] = RawStream()(st)
        elif isinstance(st, ast.AlterTableStmt):
            surface["alters"].add(RawStream()(st))
        elif isinstance(st, ast.ViewStmt):
            surface["views"][st.view.relname] = RawStream()(st)
        elif isinstance(st, ast.IndexStmt) and st.idxname:
            surface["indexes"][st.idxname] = RawStream()(st)
        elif isinstance(st, ast.CreateTrigStmt):
            surface["triggers"][(st.relation.relname, st.trigname)] = RawStream()(st)
        elif isinstance(st, ast.CreatePolicyStmt):
            surface["policies"][(st.table.relname, st.policy_name)] = RawStream()(st)
        elif isinstance(st, ast.InsertStmt):
            surface["inserts"].setdefault(st.relation.relname, []).append(RawStream()(st))
        elif isinstance(st, CreateFunctionStmt):
            name = st.funcname[-1].sval if st.funcname else "?"
            surface["functions"][name] = _normalize_fn_ast(st)
            is_secdef = any(
                o.defname == "security"
                and getattr(getattr(o, "arg", None), "boolval", False)
                for o in (st.options or ())
            )
            if is_secdef and name != "get_platform_metrics":
                surface["unlocked_secdef"].add(name)
    return surface


if production_sql:
    prod_stripped = re.sub(r"\\copy\b.*", "", production_sql)
    try:
        prod_statements = parse_sql(prod_stripped)
        ok(f"production.sql parses as PostgreSQL ({len(prod_statements)} statements)")
    except Exception as exc:  # noqa: BLE001
        bad(f"production.sql parse error: {exc}")
        prod_statements = []

    if prod_statements:
        schema_surface = _extract_parity_surface(statements)
        prod_surface = _extract_parity_surface(prod_statements)

        for category in ("tables", "views", "indexes", "triggers", "policies", "functions"):
            s_map = schema_surface[category]
            p_map = prod_surface[category]
            missing_in_prod = sorted(set(s_map) - set(p_map))
            extra_in_prod = sorted(set(p_map) - set(s_map))
            drifted = sorted(
                k for k in (set(s_map) & set(p_map)) if s_map[k] != p_map[k]
            )
            if missing_in_prod or extra_in_prod or drifted:
                bad(
                    f"production.sql {category} drift vs schema.sql "
                    f"(missing={missing_in_prod}, extra={extra_in_prod}, drifted={drifted})"
                )
            else:
                ok(f"production.sql {category} match schema.sql ({len(s_map)})")

        if schema_surface["alters"] == prod_surface["alters"]:
            ok(f"production.sql ALTER TABLE statements match schema.sql ({len(schema_surface['alters'])})")
        else:
            only_s = sorted(schema_surface["alters"] - prod_surface["alters"])
            only_p = sorted(prod_surface["alters"] - schema_surface["alters"])
            bad(f"production.sql ALTER TABLE drift: schema_only={len(only_s)}, prod_only={len(only_p)}")

        if schema_surface["inserts"] == prod_surface["inserts"]:
            ok("production.sql seed INSERTs (plans, products, etc.) match schema.sql")
        else:
            bad("production.sql seed INSERTs differ from schema.sql")

        prod_unlocked = [
            name
            for name in sorted(prod_surface["unlocked_secdef"])
            if not re.search(
                rf"revoke\s+execute\s+on\s+function\s+public\.{re.escape(name)}\b",
                production_sql,
                re.IGNORECASE,
            )
        ]
        if prod_unlocked:
            bad(f"production.sql SECURITY DEFINER function(s) without revoke execute: {prod_unlocked}")
        else:
            ok("production.sql locks every SECURITY DEFINER function")

# 4f: the Template type must match the real table columns.
template_type = (ROOT / "types" / "database.ts").read_text(encoding="utf-8")
type_match = re.search(r"export interface Template \{([\s\S]*?)\n\}", template_type)
if not type_match:
    bad("Template interface not found")
else:
    body = type_match.group(1)
    phantom = [c for c in ("slug", "description", "thumbnail_url", "theme") if re.search(rf"\b{c}\??:", body)]
    if phantom:
        bad(f"Template declares columns the table does not have: {', '.join(phantom)}")
    else:
        ok("Template matches the public.templates columns")

# ---------------------------------------------------------------------------
# Summary
# ---------------------------------------------------------------------------
head("Summary")
if problems:
    print(f"  {RED}{len(problems)} problem(s){RESET}")
    for problem in problems:
        print(f"    - {problem}")
    sys.exit(1)

print(f"  {GREEN}schema.sql is valid and convergent{RESET}")
if notes:
    print(f"  {YELLOW}{len(notes)} note(s){RESET}")
sys.exit(0)
