/* Hallmark · pre-emit critique: P5 H5 E5 S5 R5 V5 */
import type { MetadataRoute } from "next";
import { ALTERNATIVE_PAGES } from "@/lib/alternative-pages";
import { BEST_PAGES } from "@/lib/best-pages";
import { BLOG_POSTS } from "@/lib/blog-posts";
import { COMPARE_PAGES } from "@/lib/compare-pages";
import { classifyHost } from "@/lib/host";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolvePublicSite } from "@/lib/site-lookup";
import { logger } from "@/lib/logger";

/**
 * The public hostname for this request.
 *
 * M5e: every surface (proxy, pages, robots, sitemaps, llms.txt) must classify
 * the SAME host. The proxy prefers `x-forwarded-host` (proxy.ts), so the
 * metadata routes do too; reading only `host` let a proxy that rewrites Host
 * serve one site's page with another site's robots/sitemap.
 */
export function requestHost(headers: {
  get(name: string): string | null;
}): string {
  return (
    headers.get("x-forwarded-host") ||
    headers.get("host") ||
    ""
  );
}

export function escapeXml(unsafe: string): string {
  return unsafe.replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case "&":
        return "&amp;";
      case "'":
        return "&apos;";
      case '"':
        return "&quot;";
      default:
        return c;
    }
  });
}

/**
 * Formats sitemap entries into standard XML compliant with Google Search Crawler
 * and Sitemaps.org 0.9 schema, including Google Image Sitemap extensions.
 */
export function formatSitemapXml(entries: MetadataRoute.Sitemap): string {
  const urlNodes = entries
    .map((entry) => {
      const loc = escapeXml(entry.url);
      const lines: string[] = [`    <loc>${loc}</loc>`];

      if (entry.lastModified) {
        const d =
          entry.lastModified instanceof Date
            ? entry.lastModified
            : new Date(entry.lastModified);
        if (!isNaN(d.getTime())) {
          lines.push(`    <lastmod>${d.toISOString()}</lastmod>`);
        }
      }

      if (entry.changeFrequency) {
        lines.push(`    <changefreq>${entry.changeFrequency}</changefreq>`);
      }

      if (typeof entry.priority === "number") {
        lines.push(`    <priority>${entry.priority.toFixed(1)}</priority>`);
      }

      if (entry.images && Array.isArray(entry.images) && entry.images.length > 0) {
        for (const imgUrl of entry.images) {
          if (typeof imgUrl === "string" && imgUrl.trim()) {
            lines.push(
              `    <image:image>\n      <image:loc>${escapeXml(imgUrl.trim())}</image:loc>\n    </image:image>`
            );
          }
        }
      }

      return `  <url>\n${lines.join("\n")}\n  </url>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urlNodes}
</urlset>`.trim();
}

/**
 * Resolves all public URLs for a given request hostname, whether it is
 * the root platform (shipsprint.site) or a customer custom domain/subdomain.
 */
export async function resolveSitemapEntries(
  rawHost?: string
): Promise<MetadataRoute.Sitemap> {
  const rootDomain = (
    process.env.ROOT_DOMAIN ||
    process.env.NEXT_PUBLIC_ROOT_DOMAIN ||
    "shipsprint.site"
  )
    .toLowerCase()
    .split(":")[0]!;
  const baseUrl = `https://${rootDomain}`;

  const hostname = rawHost ? rawHost.toLowerCase().split(":")[0]! : "";
  const isPlatformHost =
    !hostname ||
    hostname === rootDomain ||
    hostname === `www.${rootDomain}` ||
    hostname === "localhost" ||
    hostname === "127.0.0.1";

  if (!isPlatformHost) {
    const classified = classifyHost(rawHost!);

    // If request is on a customer domain or customer subdomain
    if (classified.kind !== "app" && classified.value) {
      const lookup =
        classified.kind === "custom"
          ? `custom:${classified.value}`
          : classified.value;

      try {
        const admin = createAdminClient();
        const resolved = await resolvePublicSite(lookup, admin);

        if (!resolved || resolved.site.status !== "published") {
          return [];
        }

        const site = resolved.site;
        const canonicalOrigin = site.custom_domain
          ? `https://${site.custom_domain}`
          : `https://${site.slug}.${rootDomain}`;

        // M5d: deterministic lastmod. `updated_at` is the real signal; only
        // fall back to `created_at`, never to now(), which made every page
        // without updated_at look freshly modified on every crawl.
        const siteLastMod = new Date(site.updated_at || site.created_at);

        // Extract high-res media for Google Image search crawling
        const imageSet = new Set<string>();
        if (site.content?.brand?.app_icon_url) {
          imageSet.add(site.content.brand.app_icon_url);
        }
        if (site.content?.brand?.logo_url) {
          imageSet.add(site.content.brand.logo_url);
        }
        if (site.content?.hero?.device_screenshot_url) {
          imageSet.add(site.content.hero.device_screenshot_url);
        }
        if (site.content?.hero?.device_screenshot_url_secondary) {
          imageSet.add(site.content.hero.device_screenshot_url_secondary);
        }
        if (site.content?.screenshots && Array.isArray(site.content.screenshots)) {
          for (const s of site.content.screenshots) {
            if (typeof s === "string" && s.trim()) {
              imageSet.add(s.trim());
            }
          }
        }

        const homeImages = Array.from(imageSet);

        const customerRoutes: MetadataRoute.Sitemap = [
          {
            url: canonicalOrigin,
            lastModified: siteLastMod,
            changeFrequency: "weekly",
            priority: 1.0,
            ...(homeImages.length > 0 ? { images: homeImages } : {}),
          },
        ];

        // M5b: only advertise standard pages that actually exist AND are
        // published. The old code emitted privacy/terms/support/imprint for
        // every site (imprint is not even a default page), so sitemaps
        // advertised 404s and unpublished legal pages.
        const contentPages = site.content?.pages || [];
        const standardSlugs = ["privacy", "terms", "support", "imprint"];
        for (const slug of standardSlugs) {
          const page = contentPages.find((p) => p.slug === slug);
          if (!page || page.is_published === false) continue;

          customerRoutes.push({
            url: `${canonicalOrigin}/${slug}`,
            lastModified: page.updated_at
              ? new Date(page.updated_at)
              : siteLastMod,
            changeFrequency: "monthly",
            priority: 0.5,
          });
        }

        const hasBlogPosts = contentPages.some(
          (p) => p.page_type === "blog" && p.is_published !== false
        );
        const hasExplicitBlogSlug = contentPages.some((p) => p.slug === "blog");

        // Automatically provide /blog in sitemap if blog posts exist
        if (hasBlogPosts && !hasExplicitBlogSlug) {
          customerRoutes.push({
            url: `${canonicalOrigin}/blog`,
            lastModified: siteLastMod,
            changeFrequency: "weekly",
            priority: 0.7,
          });
        }

        for (const p of contentPages) {
          if (
            p.is_published !== false &&
            p.slug &&
            !standardSlugs.includes(p.slug)
          ) {
            const isBlog = p.page_type === "blog";
            const postImages: string[] = [];
            if (p.cover_image_url) {
              postImages.push(p.cover_image_url);
            }

            customerRoutes.push({
              url: `${canonicalOrigin}/${p.slug}`,
              lastModified: p.updated_at ? new Date(p.updated_at) : siteLastMod,
              changeFrequency: isBlog ? "weekly" : "monthly",
              priority: isBlog ? 0.8 : 0.6,
              ...(postImages.length > 0 ? { images: postImages } : {}),
            });
          }
        }

        return customerRoutes;
      } catch (err) {
        logger.warn("sitemap dynamic evaluation failed for customer host", {
          host: rawHost,
          error: err instanceof Error ? err.message : String(err),
        });
        return [];
      }
    }
  }

  // Root platform sitemap (shipsprint.site)
  // Deterministic lastModified avoids emitting request-time timestamps that
  // break crawler trust. Customer subdomains and custom domains serve their
  // own sitemaps via their respective hostnames above so the apex sitemap
  // contains only shipsprint.site URLs (no cross-domain GSC warnings).
  const staticLastMod = new Date("2026-12-05T00:00:00.000Z");
  return [
    {
      url: `${baseUrl}/`,
      lastModified: staticLastMod,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/pricing`,
      lastModified: staticLastMod,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/faq`,
      lastModified: staticLastMod,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/ios-app-landing-page`,
      lastModified: staticLastMod,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/android-app-landing-page`,
      lastModified: staticLastMod,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/app-store-landing-page`,
      lastModified: staticLastMod,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/use-cases/app-launch`,
      lastModified: staticLastMod,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/for/indie-makers`,
      lastModified: staticLastMod,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/blog`,
      lastModified: staticLastMod,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    ...BLOG_POSTS.map((post) => ({
      url: `${baseUrl}${post.path}`,
      lastModified: new Date(`${post.updatedAt}T00:00:00.000Z`),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    {
      url: `${baseUrl}/examples`,
      lastModified: staticLastMod,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/tools/privacy-policy-generator`,
      lastModified: staticLastMod,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    ...Object.values(COMPARE_PAGES).map((page) => ({
      url: `${baseUrl}${page.path}`,
      lastModified: staticLastMod,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...Object.values(ALTERNATIVE_PAGES).map((page) => ({
      url: `${baseUrl}${page.path}`,
      lastModified: staticLastMod,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...Object.values(BEST_PAGES).map((page) => ({
      url: `${baseUrl}${page.path}`,
      lastModified: staticLastMod,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    {
      url: `${baseUrl}/about`,
      lastModified: staticLastMod,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: staticLastMod,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/privacy`,
      lastModified: staticLastMod,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/imprint`,
      lastModified: staticLastMod,
      changeFrequency: "monthly",
      priority: 0.2,
    },
  ];
}
