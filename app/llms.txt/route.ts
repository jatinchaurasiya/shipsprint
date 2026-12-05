/* Hallmark · pre-emit critique: P5 H5 E5 S5 R5 V5 */
import { NextResponse, type NextRequest } from "next/server";
import { classifyHost } from "@/lib/host";
import { requestHost } from "@/lib/sitemap";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolvePublicSite } from "@/lib/site-lookup";
import { canUseAiDiscovery } from "@/lib/plans";
import { generateLlmsTxtContent } from "@/lib/ai-discovery";
import { LEGAL_ENTITY } from "@/lib/legal-entity";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";

function buildPlatformLlmsTxt(baseUrl: string): string {
  return [
    `# ${LEGAL_ENTITY.brand}`,
    "",
    `> ${LEGAL_ENTITY.brand}: no-code app landing page builder for indie iOS and Android developers. Operated by ${LEGAL_ENTITY.operatorName} (${LEGAL_ENTITY.tradingName}, ${LEGAL_ENTITY.country}). Launch a store-ready app landing page with App Store and Google Play links, device previews, custom domains with automated TLS, and cookieless tap tracking.`,
    "",
    "## Key Pages",
    `- [Home](${baseUrl}/): Overview, live 3-step preview, features, pricing, and FAQ`,
    `- [Pricing](${baseUrl}/pricing): Free ($0/forever), Basic ($3.99/mo), and Pro plans`,
    `- [Templates](${baseUrl}/templates): Public mobile app landing page template gallery`,
    `- [Examples](${baseUrl}/examples): Published indie app landing page showcase`,
    `- [FAQ](${baseUrl}/faq): Answers on store badges, custom domains, pricing, and privacy URLs`,
    `- [About](${baseUrl}/about): Operator identity (${LEGAL_ENTITY.operatorName}, ${LEGAL_ENTITY.tradingName}) and product scope`,
    `- [App Privacy Policy Generator](${baseUrl}/tools/privacy-policy-generator): Free privacy policy generator for iOS and Android submissions`,
    "",
    "## Legal & Contact",
    `- [Imprint](${baseUrl}/imprint): Operator identity, contact details, and DMCA procedure`,
    `- [Privacy Policy](${baseUrl}/privacy): GDPR data handling, retention, and sub-processors`,
    `- [Terms of Service](${baseUrl}/terms): Platform terms, billing via ${LEGAL_ENTITY.merchantOfRecord}, and governing law`,
    `- Support: ${LEGAL_ENTITY.supportEmail}`,
    `- Legal & Privacy: ${LEGAL_ENTITY.legalEmail}`,
    "",
  ].join("\n");
}

export async function GET(request: NextRequest) {
  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "shipsprint.site";
  const rawHost = requestHost(request.headers);
  const classified = classifyHost(rawHost);

  if (classified.kind === "app" || !classified.value) {
    const platformOrigin = `https://${rootDomain}`;
    return new NextResponse(buildPlatformLlmsTxt(platformOrigin), {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=3600, s-maxage=3600",
      },
    });
  }

  try {
    const lookup =
      classified.kind === "custom"
        ? `custom:${classified.value}`
        : classified.value;

    const admin = createAdminClient();
    const resolved = await resolvePublicSite(lookup, admin);

    if (!resolved || resolved.site.status !== "published") {
      return new NextResponse("Not Found", { status: 404 });
    }

    const { site, plan } = resolved;
    const isPro = canUseAiDiscovery(plan);

    // /llms.txt is Pro-only and must be explicitly enabled
    if (!isPro || !site.ai_discovery_enabled || !site.llms_txt_enabled) {
      return new NextResponse("Not Found", { status: 404 });
    }

    const canonicalOrigin = site.custom_domain
      ? `https://${site.custom_domain}`
      : `https://${site.slug}.${rootDomain}`;

    const textContent = generateLlmsTxtContent(site, canonicalOrigin);

    return new NextResponse(textContent, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=3600, s-maxage=3600",
      },
    });
  } catch (err) {
    logger.exception("failed to generate /llms.txt", err, { host: rawHost });
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
