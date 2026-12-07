/* Hallmark · pre-emit critique: P5 H5 E5 S5 R5 V5 */
import { NextResponse, type NextRequest } from "next/server";
import { ALTERNATIVE_PAGES } from "@/lib/alternative-pages";
import { BEST_PAGES } from "@/lib/best-pages";
import { BLOG_POSTS } from "@/lib/blog-posts";
import { COMPARE_PAGES } from "@/lib/compare-pages";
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
    `> ${LEGAL_ENTITY.brand}: no-code app landing page builder for indie iOS and Android developers. Operated by ${LEGAL_ENTITY.operatorName} (${LEGAL_ENTITY.tradingName}, ${LEGAL_ENTITY.country}). Every app uses ShipSprint's single flagship landing page layout, customized with App Store and Google Play links, device previews, custom domains with automated TLS, and cookieless tap tracking.`,
    "",
    "## Key Pages",
    `- [Home](${baseUrl}/): Product overview, interactive 3-step preview, flagship layout demo, pricing, and FAQ`,
    `- [Pricing](${baseUrl}/pricing): Free ($0/forever), Basic ($3.99/mo), and Pro plans in USD with full comparison table`,
    `- [FAQ](${baseUrl}/faq): Detailed answers on pricing, single flagship layout customization, store links, privacy URLs, and domains`,
    `- [Examples & Flagship Layout](${baseUrl}/examples): Anatomy of the single flagship ShipSprint layout`,
    `- [About](${baseUrl}/about): Operator identity (${LEGAL_ENTITY.operatorName}, ${LEGAL_ENTITY.tradingName}) and entity disambiguation`,
    `- [App Privacy Policy Generator](${baseUrl}/tools/privacy-policy-generator): Free privacy policy generator for iOS and Android submissions`,
    "",
    "## Platform & Comparison Pages",
    `- [iOS App Landing Page Builder](${baseUrl}/ios-app-landing-page): App Store badges, TestFlight links, and Guideline 5.1.1(v) privacy URLs`,
    `- [Android App Landing Page Builder](${baseUrl}/android-app-landing-page): Google Play badges, QR codes, and Data Safety privacy pages`,
    `- [App Store Landing Page Builder](${baseUrl}/app-store-landing-page): Store-link to live landing page workflow`,
    `- [App Launch Landing Page](${baseUrl}/use-cases/app-launch): Pre-launch waitlists and release-day store switches`,
    `- [For Indie App Developers](${baseUrl}/for/indie-makers): Solo launch workflow, $0 start, and custom domains`,
    `- [Blog](${baseUrl}/blog): Guides on building mobile app landing pages, Universal Links, and store review`,
    ...BLOG_POSTS.map(
      (post) => `- [${post.h1}](${baseUrl}${post.path}): ${post.metaDescription}`
    ),
    ...Object.values(BEST_PAGES).map(
      (page) => `- [${page.h1}](${baseUrl}${page.path}): ${page.metaDescription}`
    ),
    ...Object.values(COMPARE_PAGES).map(
      (page) => `- [${page.h1}](${baseUrl}${page.path}): ${page.metaDescription}`
    ),
    ...Object.values(ALTERNATIVE_PAGES).map(
      (page) => `- [${page.h1}](${baseUrl}${page.path}): ${page.metaDescription}`
    ),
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
