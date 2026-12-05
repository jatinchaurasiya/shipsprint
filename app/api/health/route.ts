import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { optionalEnv, isProduction } from "@/lib/env";
import { readPublicConfigStamp } from "@/lib/build-config";
import { isErrorReportingConfigured } from "@/lib/error-reporting";
import { logger } from "@/lib/logger";
import { assertCronAuthorized } from "@/lib/request";

export const runtime = "nodejs";

/**
 * Liveness and readiness probe.
 *
 * Reports whether the process is up, whether the environment is configured, and
 * whether the database is actually reachable. A container that reports healthy
 * while every query fails is worse than one that restarts.
 *
 * M6b: the detailed `checks` object (which env vars are set, DB status,
 * version) is configuration reconnaissance and is only returned to an internal
 * caller — one that presents the CRON_SECRET bearer token, the same trust
 * boundary the maintenance cron uses. The public internet gets `{status}` only.
 * The container healthcheck and uptime monitors only need the status code.
 */
export async function GET(request: NextRequest) {
  const started = Date.now();
  const checks: Record<string, "ok" | "missing" | "error"> = {};

  const optional = optionalEnv();
  const required = [
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
    "DODO_PAYMENTS_API_KEY",
    "DODO_PAYMENTS_WEBHOOK_KEY",
    "R2_ACCOUNT_ID",
    "R2_ACCESS_KEY_ID",
    "R2_SECRET_ACCESS_KEY",
    "R2_BUCKET_NAME",
    "CRON_SECRET",
  ] as const;

  for (const name of required) {
    checks[name] = process.env[name] ? "ok" : "missing";
  }
  checks.REDIS_URL = optional.REDIS_URL ? "ok" : "missing";

  // The runtime env check above is NOT evidence that the client bundle can
  // authenticate anyone. NEXT_PUBLIC_* values are compiled into JavaScript at
  // build time, so a container can hold correct runtime env while shipping a
  // bundle with no Supabase config — which is exactly what reached production
  // twice: /api/health answered "healthy", every page rendered, and signup was
  // deadlocked because the browser's publicEnv() threw.
  //
  // public-config.json is written by the Dockerfile during the guarded build and
  // records what the compiler was given. The build additionally greps the
  // emitted chunks to prove the values were actually inlined, so an image that
  // reaches this point has already had that verified. This check therefore
  // reports provenance, and detects images built before the guard existed.
  const clientBundle = await readPublicConfigStamp();
  checks.CLIENT_BUNDLE_CONFIG =
    clientBundle === "missing" && !isProduction() ? "ok" : clientBundle;

  // Real database round-trip, not just a config check.
  let database: "ok" | "error" = "error";
  try {
    const { error } = await createAdminClient()
      .from("plans")
      .select("id")
      .limit(1);
    database = error ? "error" : "ok";
  } catch {
    database = "error";
  }

  const failing = Object.entries(checks)
    .filter(([, status]) => status !== "ok")
    .map(([name]) => name);
  const missing = Object.entries(checks)
    .filter(([, status]) => status === "missing")
    .map(([name]) => name);

  const healthy = database === "ok" && failing.length === 0;
  const status = healthy ? "healthy" : "degraded";
  const httpStatus = healthy ? 200 : 503;

  // M6c: a non-200 health result is an operator-visible event, not just a
  // container restart. Log it at error level so log-based alerting fires.
  if (!healthy) {
    logger.error("health check degraded", {
      database,
      failing,
      missing,
      clientBundle: checks.CLIENT_BUNDLE_CONFIG,
    });
  }

  // Internal caller: CRON_SECRET Bearer token only (no URL query params,
  // avoiding secret leaks into proxy/container access logs).
  const isInternal = assertCronAuthorized(request);

  if (!isInternal) {
    return NextResponse.json(
      { status, database, durationMs: Date.now() - started },
      { status: httpStatus }
    );
  }

  return NextResponse.json(
    {
      status,
      checks,
      failing,
      missing,
      database,
      durationMs: Date.now() - started,
      version: process.env.npm_package_version ?? "unknown",
      errorReporting: isErrorReportingConfigured() ? "sentry" : "logs-only",
    },
    { status: httpStatus }
  );
}