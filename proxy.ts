import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { buildCsp, generateCspNonce, type Surface } from "@/lib/csp";
import {
  canonicalOrigin,
  postSignupDestination,
  safeRedirectPath,
} from "@/lib/redirect";

/**
 * Network boundary for the app.
 *
 * Three responsibilities:
 *   1. Auth redirects and session refresh, for the dashboard and auth entry pages.
 *   2. Rewriting customer subdomains and custom domains to /site/[lookup].
 *   3. Generating a fresh per-request cryptographic CSP nonce (`x-nonce` +
 *      `Content-Security-Policy`) on HTML surfaces so Next.js 16 hydration
 *      scripts execute cleanly without `'unsafe-inline'` in `script-src`.
 */

type HostKind = "app" | "subdomain" | "custom";

const rootDomain = (
  process.env.ROOT_DOMAIN ||
  process.env.NEXT_PUBLIC_ROOT_DOMAIN ||
  "localhost:3000"
)
  .toLowerCase()
  .split(":")[0]!;

const r2Domain = (
  process.env.R2_PUBLIC_DOMAIN || ""
)
  .toLowerCase()
  .split(":")[0]!;

/**
 * Hosts that serve the application itself. `APP_HOSTS` exists so preview and
 * staging deployments do not get rewritten as customer custom domains.
 */
const appHosts = new Set<string>([
  rootDomain,
  `www.${rootDomain}`,
  `assets.${rootDomain}`,
  "assets.localhost",
  ...(r2Domain ? [r2Domain] : []),
  "localhost",
  "127.0.0.1",
  ...(process.env.APP_HOSTS ?? "")
    .split(",")
    .map((host) => host.trim().toLowerCase().split(":")[0]!)
    .filter(Boolean),
]);

export function classifyHost(rawHost: string): { kind: HostKind; value: string | null } {
  const hostname = rawHost.toLowerCase().split(":")[0]!;
  if (!hostname) return { kind: "app", value: null };

  if (appHosts.has(hostname)) return { kind: "app", value: null };

  // Customer subdomain: myapp.shipsprint.site, or myapp.localhost in dev.
  if (hostname.endsWith(`.${rootDomain}`)) {
    const label = hostname.slice(0, -(rootDomain.length + 1));
    if (label) return { kind: "subdomain", value: label };
  }
  if (hostname.endsWith(".localhost")) {
    const label = hostname.slice(0, -".localhost".length);
    if (label) return { kind: "subdomain", value: label };
  }

  // Everything else is a candidate custom domain. The database lookup decides
  // whether it exists, and Caddy's on-demand TLS `ask` endpoint independently
  // gates certificate issuance.
  return { kind: "custom", value: hostname };
}

/**
 * Normalizes redundant `/site` or `/site/<slug>` prefixes requested on customer
 * subdomains or custom domains.
 */
export function stripCustomerSitePrefix(pathname: string, hostValue: string): string | null {
  if (pathname !== "/site" && !pathname.startsWith("/site/")) {
    return null;
  }

  let rest = pathname.slice("/site".length);
  if (rest.startsWith("/")) {
    rest = rest.slice(1);
  }

  if (!rest) {
    return "/";
  }

  const segments = rest.split("/").filter(Boolean);
  if (segments.length === 0) {
    return "/";
  }

  const first = segments[0]!.toLowerCase();
  const hostVal = hostValue.toLowerCase();

  if (
    first === hostVal ||
    first === `custom:${hostVal}` ||
    (hostVal.includes(".") && first === hostVal.split(".")[0])
  ) {
    segments.shift();
  } else if (segments.length === 1 && !["privacy", "terms", "support", "imprint"].includes(first)) {
    return "/";
  } else if (segments.length > 1) {
    segments.shift();
  }

  const remaining = segments.join("/");
  return remaining ? `/${remaining}` : "/";
}

/** Paths that need a refreshed session and an auth redirect. */
function needsAuth(pathname: string) {
  return (
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname.startsWith("/dashboard")
  );
}

/** Non-HTML endpoints that never render React pages or require script nonces. */
function isNonHtmlPath(pathname: string): boolean {
  return (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/uploads") ||
    pathname.startsWith("/api/") ||
    pathname === "/api" ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml" ||
    pathname === "/site.xml" ||
    pathname === "/llms.txt" ||
    pathname === "/favicon.ico"
  );
}

function createNonceContext(request: NextRequest, surface: Surface) {
  const nonce = generateCspNonce();
  const csp = buildCsp(surface, {
    nonce,
    isDev: process.env.NODE_ENV === "development",
    supabaseOrigin: process.env.NEXT_PUBLIC_SUPABASE_URL ?? null,
  });

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  return { nonce, csp, requestHeaders };
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const rawHost = request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
  const host = classifyHost(rawHost);

  // If customer subdomain or custom domain, rewrite to /site/[lookup].
  if (host.kind !== "app" && host.value) {
    if (
      pathname.startsWith("/_next") ||
      pathname.startsWith("/uploads") ||
      pathname.startsWith("/api/track") ||
      pathname.startsWith("/api/subscribe") ||
      pathname === "/api/report-error" ||
      pathname === "/api/caddy/ask" ||
      pathname === "/api/health" ||
      pathname === "/robots.txt" ||
      pathname === "/sitemap.xml" ||
      pathname === "/site.xml" ||
      pathname === "/llms.txt" ||
      pathname === "/favicon.ico"
    ) {
      return NextResponse.next();
    }

    const normalizedPath = stripCustomerSitePrefix(pathname, host.value);
    if (normalizedPath !== null) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = normalizedPath;
      return NextResponse.redirect(redirectUrl, 308);
    }

    const subpath = pathname === "/" ? "" : pathname;
    const sitePrefix = host.kind === "custom" ? `custom:${host.value}` : host.value;
    const url = request.nextUrl.clone();
    url.pathname = `/site/${sitePrefix}${subpath}`;

    const { csp, requestHeaders } = createNonceContext(request, "customer");
    const response = NextResponse.rewrite(url, {
      request: { headers: requestHeaders },
    });
    response.headers.set("Content-Security-Policy", csp);
    return response;
  }

  // App host non-HTML endpoints (APIs, uploads, robots/sitemaps/llms.txt).
  if (isNonHtmlPath(pathname)) {
    return NextResponse.next();
  }

  // Customer site previews rendered on the platform host (/site/<slug>) also
  // use the strict customer CSP so they never inherit marketing analytics rules.
  const surface: Surface =
    pathname === "/site" || pathname.startsWith("/site/")
      ? "customer"
      : "marketing";

  const { csp, requestHeaders } = createNonceContext(request, surface);

  if (!needsAuth(pathname)) {
    const response = NextResponse.next({
      request: { headers: requestHeaders },
    });
    response.headers.set("Content-Security-Policy", csp);
    return response;
  }

  const { supabaseResponse, user } = await updateSession(request, requestHeaders);
  const origin = canonicalOrigin(request.url);

  if (pathname.startsWith("/dashboard") && !user) {
    const loginUrl = new URL("/login", origin);
    loginUrl.searchParams.set(
      "next",
      safeRedirectPath(request.nextUrl.pathname + request.nextUrl.search)
    );
    return NextResponse.redirect(loginUrl);
  }

  if ((pathname === "/login" || pathname === "/signup") && user) {
    const destination =
      pathname === "/signup"
        ? postSignupDestination(request.nextUrl.searchParams)
        : safeRedirectPath(request.nextUrl.searchParams.get("next"));

    const entry = destination.split(/[?#]/)[0];
    if (entry === "/login" || entry === "/signup") {
      return NextResponse.redirect(new URL("/dashboard", origin));
    }
    return NextResponse.redirect(new URL(destination, origin));
  }

  supabaseResponse.headers.set("Content-Security-Policy", csp);
  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Everything except static assets. API routes are included so they can be
     * classified, but `isNonHtmlPath` / `needsAuth` short-circuits before
     * session refresh or nonce injection.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?)$).*)",
  ],
};
