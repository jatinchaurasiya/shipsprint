import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * H6 regression guard — the site-limit trigger must be race-free and fail
 * closed.
 *
 * Original defect: `enforce_site_limit()` counted sites without serializing
 * concurrent inserts (TOCTOU), so N parallel requests could all pass the
 * check. It also returned NEW when the profile was missing (`v_limit IS NULL`),
 * letting direct PostgREST writes bypass the plan limit entirely.
 *
 * These tests fail if the advisory lock, the fail-closed branch, the trigger,
 * the EXECUTE lock, or the migration is removed.
 */

const ROOT = process.cwd();
const SCHEMA = readFileSync(join(ROOT, "supabase/schema.sql"), "utf8");
const MIGRATION = join(ROOT, "supabase/migrations/019_harden_site_limit.sql");

function triggerBody(): string {
  const match = SCHEMA.match(
    /create\s+or\s+replace\s+function\s+public\.enforce_site_limit[\s\S]*?\$\$;/i,
  );
  return match?.[0] ?? "";
}

describe("H6 — enforce_site_limit()", () => {
  it("is SECURITY DEFINER with a pinned search_path", () => {
    const body = triggerBody();
    expect(body).not.toBe("");
    expect(body).toMatch(/security\s+definer/i);
    expect(body).toMatch(/set\s+search_path/i);
  });

  it("serializes concurrent inserts per user with an advisory xact lock", () => {
    expect(triggerBody()).toMatch(/pg_advisory_xact_lock\s*\(/i);
    expect(triggerBody()).toMatch(/hashtext\s*\(\s*new\.user_id::text\s*\)/i);
  });

  it("fails closed when the profile is missing", () => {
    const body = triggerBody();
    expect(body).toMatch(/Profile not found for user/);
    expect(body).toMatch(/check_violation/);
    expect(body).not.toMatch(/No profile yet/i);
    expect(body).not.toMatch(
      /if\s+v_limit\s+is\s+null\s+then\s+return\s+new/i,
    );
  });

  it("still enforces the plan's site_limit", () => {
    expect(triggerBody()).toMatch(/pl\.site_limit/i);
    expect(triggerBody()).toMatch(/v_count\s*>=\s*v_limit/i);
    expect(triggerBody()).toMatch(/Site limit reached/i);
  });

  it("fires BEFORE INSERT on public.sites", () => {
    expect(SCHEMA).toMatch(
      /create\s+trigger\s+trg_enforce_site_limit\s+before\s+insert\s+on\s+public\.sites/i,
    );
  });

  it("locks EXECUTE so clients cannot call the trigger function via RPC", () => {
    expect(SCHEMA).toMatch(
      /revoke\s+execute\s+on\s+function\s+public\.enforce_site_limit\(\)\s+from\s+public,\s*anon,\s*authenticated/i,
    );
    expect(SCHEMA).toMatch(
      /grant\s+execute\s+on\s+function\s+public\.enforce_site_limit\(\)\s+to\s+service_role/i,
    );
  });
});

describe("H6 — idempotent, self-verifying migration ships", () => {
  it("exists", () => {
    expect(existsSync(MIGRATION)).toBe(true);
  });

  it("installs the hardened function and verifies itself", () => {
    const mig = readFileSync(MIGRATION, "utf8");
    expect(mig).toMatch(
      /create\s+or\s+replace\s+function\s+public\.enforce_site_limit/i,
    );
    expect(mig).toMatch(/create\s+trigger\s+trg_enforce_site_limit/i);
    expect(mig).toMatch(/pg_advisory_xact_lock/);
    expect(mig).toMatch(/Profile not found for user/);
    expect(mig).toMatch(/pg_get_functiondef/);
    expect(mig).toMatch(/notify\s+pgrst/i);
  });
});

describe("H6 — the API maps the trigger error to a usable response", () => {
  const src = readFileSync(join(ROOT, "app/api/sites/route.ts"), "utf8");

  it("maps check_violation (23514) to 400 with the trigger message", () => {
    expect(src).toMatch(/insertError\.code === "23514"/);
    expect(src).toMatch(/insertError\.message/);
    expect(src).toMatch(/status: 400/);
  });
});
