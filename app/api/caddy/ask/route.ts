import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { logger } from "@/lib/logger";
import { rateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { normalizeHostname } from "@/lib/redirect";

/**
 * Caddy on-demand TLS authorization endpoint (internal-only).
 *
 * Caddy calls this directly over the private container network before it
 * requests a certificate for an incoming hostname. Public reverse-proxy blocks
 * in `infra/Caddyfile` block `/api/caddy/ask*`, proxied requests carrying
 * `x-forwarded-for` / `x-forwarded-host` are rejected, and an optional
 * `CADDY_ASK_SECRET` shared token is verified via `timingSafeEqual`.
 *
 * Returning 200 authorizes issuance ONLY when:
 *   1. The hostname is an explicit platform host (`root`, `www`, `assets`, or
 *      `PLATFORM_HOSTS`), OR
 *   2. It is a subdomain of `ROOT_DOMAIN` matching a PUBLISHED site, OR
 *   3. It is a custom domain matching a PUBLISHED site whose
 *      `domain_verifications` row has verified TXT ownership
 *      (`status` in `'pending_validation'`, `'active'`).
 *
 * This handler is strictly read-only — it NEVER mutates `ssl_status`.
 */

export const runtime = "nodejs";

function timingSafeMatch(actual: string | null, expected: string): boolean {
  if (!actual) return false;
  const a = Buffer.from(actual);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function GET(request: NextRequest) {
  // Reject any request forwarded through an external reverse proxy. Caddy's
  // internal `on_demand_tls` client talks directly to `app:3000` without
  // forwarding headers.
  if (
    request.headers.get("x-forwarded-for") ||
    request.headers.get("x-forwarded-host")
  ) {
    return new NextResponse(null, { status: 403 });
  }

  const expectedSecret = process.env.CADDY_ASK_SECRET?.trim();
  if (expectedSecret) {
    const providedSecret =
      request.headers.get("x-caddy-ask-secret") ??
      request.nextUrl.searchParams.get("token");
    if (!timingSafeMatch(providedSecret, expectedSecret)) {
      return new NextResponse(null, { status: 403 });
    }
  }

  const rawDomain = request.nextUrl.searchParams.get("domain");
  const domain = normalizeHostname(rawDomain ?? "");

  if (!domain) {
    return new NextResponse(null, { status: 403 });
  }

  // Rate limit per normalized domain so one flooded or invalid domain cannot
  // exhaust a shared bucket for unrelated customer domains.
  const limit = await rateLimit({
    identifier: domain,
    bucket: "caddy-ask-domain",
    limit: 30,
    windowSeconds: 60,
  });
  if (!limit.success) {
    return new NextResponse(null, {
      status: 403,
      headers: rateLimitHeaders(limit),
    });
  }

  try {
    const rootDomain = (
      process.env.ROOT_DOMAIN ||
      process.env.NEXT_PUBLIC_ROOT_DOMAIN ||
      "shipsprint.site"
    )
      .toLowerCase()
      .split(":")[0]!;

    const platformHosts = new Set<string>([
      rootDomain,
      `www.${rootDomain}`,
      `assets.${rootDomain}`,
      ...(process.env.PLATFORM_HOSTS || "")
        .split(",")
        .map((h) => h.trim().toLowerCase().split(":")[0]!)
        .filter(Boolean),
    ]);

    if (platformHosts.has(domain)) {
      return new NextResponse(null, { status: 200 });
    }

    const admin = createAdminClient();

    if (domain.endsWith(`.${rootDomain}`)) {
      const slug = domain.slice(0, -(rootDomain.length + 1));
      const { data: site } = await admin
        .from("sites")
        .select("id, custom_domain, status")
        .eq("slug", slug)
        .eq("status", "published")
        .maybeSingle();

      if (!site) {
        logger.warn("denied on-demand TLS for unknown or unpublished subdomain", {
          domain,
        });
        return new NextResponse(null, { status: 403 });
      }

      logger.info("authorized on-demand TLS", { domain, site_id: site.id });
      return new NextResponse(null, { status: 200 });
    }

    const { data: site } = await admin
      .from("sites")
      .select("id, custom_domain, status")
      .eq("custom_domain", domain)
      .eq("status", "published")
      .maybeSingle();

    if (!site) {
      logger.warn("denied on-demand TLS for unknown or unpublished domain", {
        domain,
      });
      return new NextResponse(null, { status: 403 });
    }

    // Custom domains MUST have verified TXT ownership (`pending_validation` or
    // `active`) before Caddy is permitted to request a certificate.
    const { data: verification } = await admin
      .from("domain_verifications")
      .select("status")
      .eq("site_id", site.id)
      .maybeSingle();

    if (
      !verification ||
      (verification.status !== "active" &&
        verification.status !== "pending_validation")
    ) {
      logger.warn("denied on-demand TLS for unverified custom domain", {
        domain,
        site_id: site.id,
        verification_status: verification?.status ?? null,
      });
      return new NextResponse(null, { status: 403 });
    }

    logger.info("authorized on-demand TLS", { domain, site_id: site.id });
    return new NextResponse(null, { status: 200 });
  } catch (error) {
    // Fail closed. If the allow-list cannot be consulted, do not issue.
    logger.exception("on-demand TLS check failed", error, { domain });
    return new NextResponse(null, { status: 403 });
  }
}
