/* Hallmark · pre-emit critique: P5 H5 E5 S5 R5 V5 */
import { NextResponse, type NextRequest } from "next/server";
import { classifyHost } from "@/lib/host";
import { requestHost, resolveSitemapEntries, formatSitemapXml } from "@/lib/sitemap";

export const dynamic = "force-dynamic";

/**
 * Route handler for /site.xml.
 * On the root platform host, permanently consolidates to /sitemap.xml to avoid
 * duplicate sitemap indexing. On customer hosts, produces valid XML with
 * Sitemaps.org and Google Image namespaces.
 */
export async function GET(request: NextRequest) {
  const host = requestHost(request.headers);
  const classified = classifyHost(host);

  if (classified.kind === "app") {
    const rootDomain = (
      process.env.ROOT_DOMAIN ||
      process.env.NEXT_PUBLIC_ROOT_DOMAIN ||
      "shipsprint.site"
    )
      .toLowerCase()
      .split(":")[0]!;
    return NextResponse.redirect(`https://${rootDomain}/sitemap.xml`, 301);
  }

  const entries = await resolveSitemapEntries(host);
  const xml = formatSitemapXml(entries);

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control":
        "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
      // M5g: a sitemap is machine-readable, but advertising it in robots.txt
      // while marking it noindex is contradictory. Sitemaps are not indexed
      // documents; the header only told crawlers to ignore the file itself.
    },
  });
}
