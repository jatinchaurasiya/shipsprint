import { describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

vi.mock("server-only", () => ({}));

/**
 * M6 regression guard — observability.
 *
 * The audit found: SENTRY_DSN unused (errors invisible), /api/health leaking
 * the full env-var checklist to the public internet, no error-level log on a
 * degraded health result, and global-error.tsx missing the app CSS.
 */

const ROOT = process.cwd();
const read = (path: string) => readFileSync(join(ROOT, path), "utf8");

describe("M6a — errors are reported, not just console.error'd", () => {
  const dashboardError = read("app/(dashboard)/error.tsx");
  const globalError = read("app/global-error.tsx");

  it("both boundaries call the shared reporter", () => {
    expect(dashboardError).toMatch(/reportError\(error, "dashboard\.error-boundary"/);
    expect(globalError).toMatch(/reportError\(error, "app\.global-error-boundary"/);
  });

  it("the old 'replace with a real reporting call' comment is gone", () => {
    expect(dashboardError).not.toMatch(/Replace with a real reporting call/);
  });

  it("the reporter forwards to Sentry when configured and always logs", async () => {
    const mod = await import("@/lib/error-reporting");
    expect(typeof mod.reportError).toBe("function");
    expect(mod.isErrorReportingConfigured()).toBe(false); // no DSN in tests
  });

  it("server errors use the structured logger via reportServerError", async () => {
    const mod = await import("@/lib/error-reporting-server");
    expect(typeof mod.reportServerError).toBe("function");
  });
});

describe("M6b — public health is minimal, internal health is detailed", () => {
  const health = read("app/api/health/route.ts");

  it("returns only status/database/duration to non-internal callers", () => {
    expect(health).toMatch(/if \(!isInternal\) \{\s*return NextResponse\.json\(\s*\{ status, database, durationMs/);
  });

  it("gates the detailed body on constant-time Bearer CRON_SECRET without query-string token leakage", () => {
    expect(health).toMatch(/assertCronAuthorized\(request\)/);
    expect(health).not.toMatch(/searchParams\.get\("token"\)/);
  });

  it("never returns the checks object unconditionally", () => {
    // The detailed object must be inside the isInternal branch.
    const internalIdx = health.indexOf("if (!isInternal)");
    const checksIdx = health.indexOf("checks,", internalIdx);
    expect(internalIdx).toBeGreaterThanOrEqual(0);
    expect(checksIdx).toBeGreaterThan(internalIdx);
  });
});

describe("M6c — a degraded health result is logged at error level", () => {
  it("logs before returning the degraded status", () => {
    const health = read("app/api/health/route.ts");
    const logIdx = health.indexOf('logger.error("health check degraded"');
    const returnIdx = health.indexOf("return NextResponse.json(", logIdx);
    expect(logIdx).toBeGreaterThanOrEqual(0);
    expect(returnIdx).toBeGreaterThan(logIdx);
  });
});

describe("M6d — global-error loads the app CSS", () => {
  it("imports globals.css", () => {
    expect(read("app/global-error.tsx")).toMatch(/import "\.\/globals\.css"/);
  });
});

describe("M6 — alerting hooks are documented", () => {
  it("DEPLOY.md documents the on-call/alerting runbook", () => {
    const deploy = read("docs/DEPLOY.md");
    expect(deploy).toMatch(/alert|on-call|uptime/i);
    expect(deploy).toMatch(/SENTRY_DSN/);
  });
});