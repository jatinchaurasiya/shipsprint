/* Hallmark · pre-emit critique: P5 H5 E5 S5 R5 V5 */
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { logger } from "@/lib/logger";
import { isValidUuid } from "@/lib/validation";
import { canUseAiDiscovery, extractPlanFromRelation } from "@/lib/plans";
import { rateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { clientKey } from "@/lib/request";
import { assertPublicHostname } from "@/lib/ssrf";
import { calculateDiscoverabilityHealth } from "@/lib/ai-discovery";
import type { Site, Plan } from "@/types/database";

export const runtime = "nodejs";

const SCAN_FETCH_TIMEOUT_MS = 4_000;

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid site ID." }, { status: 400 });
  }
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Rate limiting: 10 diagnostic scans per minute per user/site
    const limit = await rateLimit({
      identifier: `${clientKey(request)}:${user.id}:${id}`,
      bucket: "ai-discovery-scan",
      limit: 10,
      windowSeconds: 60,
    });

    if (!limit.success) {
      return NextResponse.json(
        { error: "Too many scans requested. Please wait a moment before trying again." },
        { status: 429, headers: rateLimitHeaders(limit) }
      );
    }

    // Verify site belongs to user
    const { data: site, error: fetchError } = await supabase
      .from("sites")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (fetchError || !site) {
      return NextResponse.json(
        { error: "Landing page not found or access denied." },
        { status: 404 }
      );
    }

    // Server-side plan entitlement verification
    const { data: profile } = await supabase
      .from("profiles")
      .select("*, plans(*)")
      .eq("id", user.id)
      .single();

    const plan: Plan | null = extractPlanFromRelation(profile?.plans);

    if (!canUseAiDiscovery(plan)) {
      return NextResponse.json(
        {
          error:
            "AI Search & LLM Discoverability requires the Pro plan. Upgrade to enable.",
        },
        { status: 403 }
      );
    }

    const typedSite = site as Site;
    const isPublished = typedSite.status === "published";

    // HIGH-3: If a custom domain is attached, require verified ownership/routing
    // status === "active" AND verify DNS resolves exclusively to public IPs.
    if (typedSite.custom_domain) {
      const { data: verification } = await supabase
        .from("domain_verifications")
        .select("status")
        .eq("site_id", id)
        .maybeSingle();

      if (verification?.status !== "active") {
        return NextResponse.json(
          {
            error:
              "Connect and verify your custom domain before scanning its live endpoints.",
          },
          { status: 403 }
        );
      }

      if (isPublished) {
        const dnsGuard = await assertPublicHostname(typedSite.custom_domain);
        if (!dnsGuard.ok) {
          logger.warn("blocked AI scan SSRF target", {
            site_id: id,
            custom_domain: typedSite.custom_domain,
            reason: dnsGuard.reason,
          });
          return NextResponse.json(
            {
              error:
                "Custom domain resolves to a restricted or non-public address.",
            },
            { status: 400 }
          );
        }
      }
    }

    // Strictly resolve target domain from verified site properties
    const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "localhost:3000";
    const appOrigin = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    const targetBaseUrl = typedSite.custom_domain
      ? `https://${typedSite.custom_domain}`
      : rootDomain.includes("localhost")
      ? `${appOrigin}/site/${typedSite.slug}`
      : `https://${typedSite.slug}.${rootDomain}`;

    const robotsUrl = typedSite.custom_domain
      ? `https://${typedSite.custom_domain}/robots.txt`
      : rootDomain.includes("localhost")
      ? `${appOrigin}/robots.txt`
      : `https://${typedSite.slug}.${rootDomain}/robots.txt`;

    const sitemapUrl = typedSite.custom_domain
      ? `https://${typedSite.custom_domain}/sitemap.xml`
      : rootDomain.includes("localhost")
      ? `${appOrigin}/sitemap.xml`
      : `https://${typedSite.slug}.${rootDomain}/sitemap.xml`;

    let isLiveReachable = false;
    let robotsAccessible = false;
    let sitemapAccessible = false;

    // Real HTTP diagnostic verification: all 3 requests run concurrently with
    // strict redirect: "error" (blocking 302 SSRF redirects) and bounded 4s timeouts.
    if (isPublished) {
      const fetchChecked = (url: string, accept: string) =>
        fetch(url, {
          method: "GET",
          headers: {
            "User-Agent": "ShipSprint-Discoverability-Auditor/1.0 (+https://shipsprint.site)",
            Accept: accept,
          },
          redirect: "error",
          signal: AbortSignal.timeout(SCAN_FETCH_TIMEOUT_MS),
          cache: "no-store",
        }).catch(() => null);

      const [pageRes, rRes, sRes] = await Promise.all([
        fetchChecked(targetBaseUrl, "text/html"),
        fetchChecked(robotsUrl, "text/plain"),
        fetchChecked(sitemapUrl, "application/xml,text/xml"),
      ]);

      isLiveReachable = Boolean(pageRes?.ok);
      robotsAccessible = Boolean(rRes?.ok);
      sitemapAccessible = Boolean(sRes?.ok);
    }

    const health = calculateDiscoverabilityHealth(typedSite, {
      isLiveReachable,
      robotsAccessible,
      sitemapAccessible,
    });

    // Save diagnostic results to database
    const nowIso = new Date().toISOString();
    const { error: updateError } = await supabase
      .from("sites")
      .update({
        ai_score: health.score,
        ai_last_scan: nowIso,
        ai_check_results: health.checks,
        updated_at: nowIso,
      })
      .eq("id", id);

    if (updateError) {
      logger.warn("failed to persist ai discovery scan results", {
        site_id: id,
        detail: updateError.message,
      });
    }

    return NextResponse.json({
      success: true,
      scannedAt: nowIso,
      targetUrl: targetBaseUrl,
      health,
    });
  } catch (error) {
    logger.exception("ai discovery scan failed", error, { site_id: id });
    return NextResponse.json(
      { error: "Unable to complete diagnostic check right now." },
      { status: 500 }
    );
  }
}
