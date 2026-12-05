import "server-only";

import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

/**
 * Client identification for rate limiting.
 *
 * The raw IP is never stored or returned. It is salted and truncated to 128
 * bits, which is enough to make a per-client bucket work while keeping the
 * value non-reversible. The salt rotates daily so hashes cannot be correlated
 * across days or brute-forced against a known IP range.
 */

function dailySalt() {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "dev-salt";
  const day = new Date().toISOString().slice(0, 10);
  return createHash("sha256").update(`${secret}:${day}`).digest();
}

function normalizeIpCandidate(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let cleaned = raw.trim().replace(/^\[|\]$/g, "");
  if (!cleaned) return null;
  if (cleaned.toLowerCase().startsWith("::ffff:")) {
    cleaned = cleaned.slice(7);
  }
  return cleaned || null;
}

/**
 * Extracts the client IP behind our Caddy reverse proxy without trusting
 * client-supplied left-most `X-Forwarded-For` entries (spoofable when upstream
 * proxies append rather than replace).
 *
 * Priority:
 *   1. `x-real-ip` — set directly from `{remote_host}` by Caddy.
 *   2. Right-most non-empty `x-forwarded-for` entry — appended by the nearest
 *      trusted proxy hop, never client-controlled.
 *   3. `cf-connecting-ip` — only if neither header above is present.
 */
export function getClientIp(request: NextRequest): string {
  const realIp = normalizeIpCandidate(request.headers.get("x-real-ip"));
  if (realIp) return realIp;

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const entries = forwarded
      .split(",")
      .map((entry) => normalizeIpCandidate(entry))
      .filter((entry): entry is string => Boolean(entry));
    const rightMost = entries[entries.length - 1];
    if (rightMost) return rightMost;
  }

  return (
    normalizeIpCandidate(request.headers.get("cf-connecting-ip")) ?? "unknown"
  );
}

/** Opaque, non-reversible, daily-rotating client key. */
export function clientKey(request: NextRequest): string {
  const ip = getClientIp(request);
  const userAgent = request.headers.get("user-agent") ?? "";
  return createHash("sha256")
    .update(dailySalt())
    .update(`${ip}|${userAgent}`)
    .digest("hex")
    .slice(0, 32);
}

/**
 * Cheap bot heuristic. Analytics numbers are worthless if a crawler or a
 * scanner is a meaningful share of traffic.
 */
export function looksLikeBot(request: NextRequest): boolean {
  const ua = request.headers.get("user-agent") ?? "";
  if (!ua) return true;

  if (
    request.headers.get("sec-fetch-mode") === "no-cors" &&
    !request.headers.get("sec-fetch-dest")
  ) {
    // Prefetch / beacon probes with an inconsistent fingerprint.
  }

  return /bot|crawler|spider|crawling|slurp|curl|wget|python-requests|headless|phantomjs|axios|okhttp|libwww|scrapy|monitoring|uptime|pingdom/i.test(
    ua
  );
}

export function requestId(request: NextRequest): string {
  return request.headers.get("x-request-id") ?? randomUUID();
}

function constantTimeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/** Guard for cron and internal diagnostic endpoints (Bearer header + constant-time). */
export function assertCronAuthorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const header = request.headers.get("authorization") ?? "";
  return constantTimeEqual(header, `Bearer ${secret}`);
}
