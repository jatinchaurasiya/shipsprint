import { NextResponse, type NextRequest } from "next/server";
import { classifyHost } from "@/lib/host";
import { requestHost } from "@/lib/sitemap";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolvePublicSite } from "@/lib/site-lookup";
import { canUseAiDiscovery } from "@/lib/plans";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

function textRobots(lines: string[]): NextResponse {
  return new NextResponse(`${lines.join("\n")}\n`, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}

export async function GET(request: NextRequest) {
  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "shipsprint.site";
  const defaultBaseUrl = `https://${rootDomain}`;

  try {
    const rawHost = requestHost(request.headers);
    const classified = classifyHost(rawHost);

    // If request is on a customer domain or customer subdomain
    if (classified.kind !== "app" && classified.value) {
      const lookup =
        classified.kind === "custom"
          ? `custom:${classified.value}`
          : classified.value;

      const admin = createAdminClient();
      const resolved = await resolvePublicSite(lookup, admin);

      if (!resolved || resolved.site.status !== "published") {
        return textRobots(["User-Agent: *", "Disallow: /"]);
      }

      const { site, plan } = resolved;
      const isPro = canUseAiDiscovery(plan);
      const isAiDiscoveryActive = isPro && Boolean(site.ai_discovery_enabled);

      const canonicalOrigin = site.custom_domain
        ? `https://${site.custom_domain}`
        : `https://${site.slug}.${rootDomain}`;

      if (isAiDiscoveryActive) {
        const searchAllowed = site.ai_search_crawling_enabled ?? true;
        const trainingAllowed = site.ai_training_crawling_enabled ?? false;

        return textRobots([
          "User-Agent: *",
          "Allow: /",
          "Disallow: /api/",
          "",
          "User-Agent: OAI-SearchBot",
          searchAllowed ? "Allow: /" : "Disallow: /",
          "",
          "User-Agent: GPTBot",
          trainingAllowed ? "Allow: /" : "Disallow: /",
          "",
          "User-Agent: PerplexityBot",
          searchAllowed ? "Allow: /" : "Disallow: /",
          "",
          "User-Agent: ClaudeBot",
          searchAllowed ? "Allow: /" : "Disallow: /",
          "",
          `Sitemap: ${canonicalOrigin}/sitemap.xml`,
        ]);
      }

      return textRobots([
        "User-Agent: *",
        "Allow: /",
        "Disallow: /api/",
        "",
        "User-Agent: Googlebot",
        "Allow: /",
        "Disallow: /api/",
        "",
        `Sitemap: ${canonicalOrigin}/sitemap.xml`,
      ]);
    }
  } catch (err) {
    logger.warn("robots.txt dynamic evaluation failed; failing restrictive", {
      error: err instanceof Error ? err.message : String(err),
    });
    return textRobots(["User-Agent: *", "Disallow: /"]);
  }

  // Root platform robots.txt (shipsprint.site)
  // User opted to allow both AI search indexing and AI model training, with
  // explicit named AI crawler groups alongside the wildcard default.
  const platformAgents = [
    "*",
    "Googlebot",
    "OAI-SearchBot",
    "GPTBot",
    "PerplexityBot",
    "ClaudeBot",
    "Claude-SearchBot",
    "Google-Extended",
  ];
  const groupLines = platformAgents.flatMap((agent) => [
    `User-Agent: ${agent}`,
    "Allow: /",
    "Disallow: /dashboard/",
    "Disallow: /api/",
    "Content-Signal: search=yes, ai-input=yes, ai-train=yes",
    "",
  ]);

  return textRobots([...groupLines, `Sitemap: ${defaultBaseUrl}/sitemap.xml`]);
}
