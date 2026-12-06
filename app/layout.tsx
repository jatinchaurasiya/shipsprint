import type { Metadata } from "next";
import localFont from "next/font/local";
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

// Self-hosted via next/font/local reading bundled @fontsource latin .woff2 files
// (zero build-time network fetches in Docker, automatic <link rel="preload">,
// font-display: swap, and no unused cyrillic/greek/vietnamese subsets).
const inter = localFont({
  src: [
    {
      path: "../node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../node_modules/@fontsource/inter/files/inter-latin-600-normal.woff2",
      weight: "600",
      style: "normal",
    },
  ],
  variable: "--font-inter",
  display: "swap",
  preload: true,
});

const geistMono = localFont({
  src: [
    {
      path: "../node_modules/@fontsource/geist-mono/files/geist-mono-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
  ],
  variable: "--font-geist-mono",
  display: "swap",
  preload: true,
});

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
      className={`${inter.variable} ${geistMono.variable} h-full antialiased`}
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
