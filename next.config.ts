import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));
const isProd = process.env.NODE_ENV === "production";

/**
 * Content-Security-Policy is intentionally not set here. The published landing
 * pages embed customer-uploaded images from an R2 domain and a future set of
 * customer custom domains, so a static policy would either break them or need a
 * wildcard that defeats the purpose. Caddy sets the CSP at the edge (see
 * infra/Caddyfile in Phase 10), where it can be scoped per-site and relaxed for
 * the authenticated dashboard.
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ...(isProd
    ? [
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains; preload",
        },
      ]
    : []),
];

const nextConfig: NextConfig = {
  // Pin Turbopack's workspace root to this repository so parent-directory
  // lockfiles outside the project never trigger root-detection warnings.
  turbopack: {
    root: projectRoot,
  },

  // Do not advertise the framework.
  poweredByHeader: false,

  // Inline Tailwind CSS into SSR/ISR HTML so mobile visitors and Lighthouse
  // incur zero render-blocking stylesheet requests on first load.
  experimental: {
    inlineCss: true,
  },

  // Emits a self-contained server bundle for the Docker image in Phase 9.
  output: "standalone",

  // Type errors must fail every build path. CI runs `tsc --noEmit`, and the
  // Docker image is built on a 16GB GitHub runner (not on the EC2 box), so the
  // old "skip in Docker to avoid OOM on small servers" reason no longer
  // applies. Leaving this on would let a manual `docker compose build` ship
  // type-broken code (H5).
  typescript: {
    ignoreBuildErrors: false,
  },

  // The AWS SDK is large and should never be traced into a route bundle.
  serverExternalPackages: ["@aws-sdk/client-s3"],

  // Enables next/image for customer uploads. Both the custom R2 domain and the
  // r2.dev fallback are needed.
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.r2.dev" },
      ...(process.env.R2_PUBLIC_DOMAIN
        ? [
            {
              protocol: "https" as const,
              hostname: process.env.R2_PUBLIC_DOMAIN,
            },
          ]
        : []),
    ],
    formats: ["image/avif", "image/webp"],
  },

  async redirects() {
    return [
      {
        source: "/templates",
        destination: "/",
        permanent: true,
      },
      {
        source: "/dashboard/templates",
        destination: "/dashboard",
        permanent: true,
      },
    ];
  },

  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
