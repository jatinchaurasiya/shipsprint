import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * M4 regression guard — database convergence and tooling.
 *
 * The audit found production.sql re-adding duplicate FKs (PGRST201), a status
 * check that rejected 'trialing' on upgraded databases, an expiry index whose
 * predicate was inverted, a rollup/prune window mismatch that could delete
 * un-rolled-up events, a db-sync script that read a directory as a file and
 * hardcoded the Windows CLI name, and a Template type/seed query referencing
 * columns the table does not have.
 */

const ROOT = process.cwd();
const read = (path: string) => readFileSync(join(ROOT, path), "utf8");

const schema = read("supabase/schema.sql");
const production = read("production.sql");
const hardening = read("supabase/migrations/002_hardening.sql");
const maintenance = read("app/api/cron/maintenance/route.ts");
const dbSync = read("scripts/db-sync.mjs");
const seed = read("scripts/seed-templates.cjs");
const types = read("types/database.ts");

describe("M4a — foreign keys are guarded by column pair, never by name", () => {
  it("neither schema.sql nor production.sql keys a guard on *_fkey", () => {
    for (const [label, sql] of [
      ["schema.sql", schema],
      ["production.sql", production],
    ] as const) {
      expect(sql, label).not.toMatch(/conname\s*=\s*'[a-z0-9_]+_fkey'/i);
    }
  });

  it("both guard sites.user_id -> profiles.id and products.plan_id -> plans.id", () => {
    for (const [label, sql] of [
      ["schema.sql", schema],
      ["production.sql", production],
    ] as const) {
      expect(sql, label).toMatch(
        /conrelid\s*=\s*'public\.sites'::regclass[\s\S]{0,400}?confrelid\s*=\s*'public\.profiles'::regclass[\s\S]{0,400}?attname\s*=\s*'user_id'/i
      );
      expect(sql, label).toMatch(
        /conrelid\s*=\s*'public\.products'::regclass[\s\S]{0,400}?confrelid\s*=\s*'public\.plans'::regclass[\s\S]{0,400}?attname\s*=\s*'plan_id'/i
      );
    }
  });
});

describe("M4b — the status check accepts 'trialing' everywhere", () => {
  it("schema.sql, production.sql and 002 all include trialing", () => {
    for (const [label, sql] of [
      ["schema.sql", schema],
      ["production.sql", production],
      ["002_hardening.sql", hardening],
    ] as const) {
      const match = sql.match(
        /subscriptions_status_check\s+check\s*\(([^)]*)\)/i
      );
      expect(match, `${label} check missing`).not.toBeNull();
      expect(match![1], label).toMatch(/trialing/);
    }
  });

  it("schema.sql and production.sql replace an existing check rather than skip it", () => {
    for (const [label, sql] of [
      ["schema.sql", schema],
      ["production.sql", production],
    ] as const) {
      expect(sql, label).toMatch(
        /drop constraint if exists subscriptions_status_check/i
      );
    }
  });
});

describe("M4c — the expiry index matches the webhook query", () => {
  it("both scripts use cancel_at_period_end = true", () => {
    for (const [label, sql] of [
      ["schema.sql", schema],
      ["production.sql", production],
    ] as const) {
      const match = sql.match(
        /idx_subscriptions_expiring[\s\S]{0,200}?cancel_at_period_end\s*=\s*(true|false)/i
      );
      expect(match, `${label} index missing`).not.toBeNull();
      expect(match?.[1]?.toLowerCase(), label).toBe("true");
    }
  });
});

describe("M4d — pruning cannot delete un-rolled-up events", () => {
  it("prune_analytics requires a telemetry_daily row", () => {
    const fn = schema.match(
      /function public\.prune_analytics[\s\S]*?\$\$ language/i
    );
    expect(fn).not.toBeNull();
    expect(fn![0]).toMatch(/telemetry_daily/);
  });

  it("prune_telemetry exists and is granted only to service_role", () => {
    expect(schema).toMatch(/function public\.prune_telemetry/i);
    expect(schema).toMatch(
      /revoke execute on function public\.prune_telemetry\(integer\)\s+from public, anon, authenticated/i
    );
    expect(schema).toMatch(
      /grant execute on function public\.prune_telemetry\(integer\)\s+to service_role/i
    );
  });

  it("the maintenance cron prunes both raw events and rollups", () => {
    expect(maintenance).toMatch(/prune_analytics/);
    expect(maintenance).toMatch(/prune_telemetry/);
  });
});

describe("M4e — db-sync runs on Linux", () => {
  it("lists the migrations directory instead of reading it as a file", () => {
    expect(dbSync).toMatch(/readdirSync/);
    expect(dbSync).not.toMatch(/readFileSync\(join\(ROOT, "supabase", "migrations"\)/);
  });

  it("does not hardcode the Windows CLI name", () => {
    expect(dbSync).not.toMatch(/execFileSync\("supabase\.cmd"/);
    expect(dbSync).toMatch(/process\.platform === "win32"/);
  });
});

describe("M4f — the Template type and seed query match the table", () => {
  it("Template has no phantom columns", () => {
    const body = types.match(/export interface Template \{([\s\S]*?)\n\}/);
    expect(body).not.toBeNull();
    for (const column of ["slug", "description", "thumbnail_url", "theme"]) {
      expect(body![1], column).not.toMatch(new RegExp(`\\b${column}\\??:`));
    }
  });

  it("the seed script selects real columns", () => {
    expect(seed).not.toMatch(/SELECT[^;]*\btheme\b/i);
    expect(seed).toMatch(/SELECT id, name, tagline, category/i);
  });
});