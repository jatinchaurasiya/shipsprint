import type { Metadata } from "next";
// Self-hosted via Fontsource (npm-bundled, zero build-time network).
// next/font/google was removed: it fetches from fonts.googleapis.com during
// `next build` and breaks CI/Docker builds (Turbopack:
// "Can't resolve '@vercel/turbopack-next/internal/font/google/font'").
// Core UI fonts loaded globally; marketing/renderer display faces
// (`plus-jakarta-sans`, `inter-tight`) are imported only by the routes that
// render `font-display` so auth and dashboard pages skip unused font CSS.
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/geist-mono/400.css";
import "@fontsource/geist-mono/500.css";
import "./globals.css";
import { AnalyticsConsent } from "@/components/analytics/analytics-consent";
import { SmoothScrollProvider } from "@/components/providers/smooth-scroll";
import { appOrigin } from "@/lib/redirect";
import {
  PLATFORM_HOME_DESCRIPTION,
  PLATFORM_HOME_TITLE,
  PLATFORM_OG_IMAGE_ALT,
  PLATFORM_SITE_NAME,
} from "@/lib/seo-metadata";

const SITE_URL = appOrigin();
const OG_IMAGE_URL = `${SITE_URL}/og-image.jpg`;

export const metadata: Metadata = {
  // metadataBase is required for Next.js to resolve relative og/twitter image
  // URLs to absolute URLs. Without it the og:image tag would emit a relative
  // path which crawlers silently ignore.
  metadataBase: new URL(SITE_URL),

  title: PLATFORM_HOME_TITLE,
  description: PLATFORM_HOME_DESCRIPTION,

  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [
      { url: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },

  // Open Graph — used by Facebook, LinkedIn, Slack, WhatsApp, iMessage, etc.
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: PLATFORM_SITE_NAME,
    title: PLATFORM_HOME_TITLE,
    description: PLATFORM_HOME_DESCRIPTION,
    images: [
      {
        url: OG_IMAGE_URL,
        width: 1024,
        height: 682,
        alt: PLATFORM_OG_IMAGE_ALT,
        type: "image/jpeg",
      },
    ],
    locale: "en_US",
  },

  // Twitter / X — summary_large_image renders the full-width banner card
  twitter: {
    card: "summary_large_image",
    title: PLATFORM_HOME_TITLE,
    description: PLATFORM_HOME_DESCRIPTION,
    images: [OG_IMAGE_URL],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col bg-white text-zinc-900 dark:bg-black dark:text-zinc-50">
        {/* Third-party analytics (GTM + Minilytics) are consent-gated and
            scoped to the marketing surface only — see AnalyticsConsent. They no
            longer load on the dashboard, auth pages, or customer sites (H4). */}
        <AnalyticsConsent />
        <SmoothScrollProvider>{children}</SmoothScrollProvider>
      </body>
    </html>
  );
}
