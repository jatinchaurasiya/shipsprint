import type { Metadata } from "next";
import { appOrigin } from "@/lib/redirect";

export const PLATFORM_SITE_NAME = "ShipSprint";
export const PLATFORM_HOME_TITLE =
  "ShipSprint — No-Code Landing Page Builder for Indie Apps";
export const PLATFORM_HOME_DESCRIPTION =
  "Launch a high-converting iOS and Android app landing page in minutes: store links, device previews, custom domains and cookieless analytics.";
export const PLATFORM_OG_IMAGE_ALT =
  "ShipSprint — Build and launch your app landing page in minutes";

export function buildMarketingMetadata(options: {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
  authors?: string[];
}): Metadata {
  const siteUrl = appOrigin();
  const ogImageUrl = `${siteUrl}/og-image.jpg`;
  const ogType = options.type ?? "website";

  return {
    title: options.title,
    description: options.description,
    alternates: {
      canonical: options.path,
    },
    openGraph: {
      type: ogType,
      url: options.path === "/" ? siteUrl : `${siteUrl}${options.path}`,
      siteName: PLATFORM_SITE_NAME,
      title: options.title,
      description: options.description,
      ...(ogType === "article"
        ? {
            publishedTime: options.publishedTime,
            modifiedTime: options.modifiedTime,
            authors: options.authors,
          }
        : {}),
      images: [
        {
          url: ogImageUrl,
          width: 1024,
          height: 682,
          alt: PLATFORM_OG_IMAGE_ALT,
          type: "image/jpeg",
        },
      ],
      locale: "en_US",
    },
    twitter: {
      card: "summary_large_image",
      title: options.title,
      description: options.description,
      images: [ogImageUrl],
    },
  };
}
