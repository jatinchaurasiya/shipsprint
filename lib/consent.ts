/**
 * Analytics consent + surface detection (H4).
 *
 * ShipSprint loads third-party analytics (Google Tag Manager + Minilytics) on
 * the MARKETING SURFACE ONLY, and only AFTER the visitor has opted in. This
 * module holds the pure decision logic so it can be unit-tested without a DOM:
 *
 *   - the consent cookie is the single source of truth (default = no tracking),
 *   - a "marketing host" is the app's own domain (never a customer subdomain or
 *     a customer custom domain, which are served by the same Next.js app at `/`),
 *   - a "marketing path" is the public homepage and the static legal pages —
 *     never `/dashboard`, `/login`, `/signup`, or a customer site.
 *
 * Keeping this pure is what makes the H4 guarantee enforceable: `shouldTrack`
 * is the only gate the analytics loader consults, and it fails closed.
 */

/** First-party cookie that records the visitor's analytics choice. */
export const CONSENT_COOKIE = "shipsprint_consent";

/** 180 days — long enough to be remembered, short enough to re-ask. */
export const CONSENT_MAX_AGE_SECONDS = 60 * 60 * 24 * 180;

export type ConsentChoice = "granted" | "denied";

/**
 * Reads the consent choice out of a `document.cookie`-style string.
 * Returns null when no decision has been recorded (the default: no tracking).
 */
export function parseConsent(
  cookie: string | null | undefined
): ConsentChoice | null {
  if (!cookie) return null;
  for (const part of cookie.split(";")) {
    const trimmed = part.trim();
    const eq = trimmed.indexOf("=");
    const name = eq === -1 ? trimmed : trimmed.slice(0, eq);
    if (name !== CONSENT_COOKIE) continue;
    const value = eq === -1 ? "" : trimmed.slice(eq + 1);
    return value === "granted" || value === "denied" ? value : null;
  }
  return null;
}

/** True only when the visitor has explicitly granted analytics consent. */
export function hasAnalyticsConsent(
  cookie: string | null | undefined
): boolean {
  return parseConsent(cookie) === "granted";
}

/**
 * The public marketing surface: the homepage and the static legal pages.
 * Everything else (dashboard, auth, customer sites) is excluded.
 */
const MARKETING_PATHS = new Set([
  "/",
  "/pricing",
  "/faq",
  "/about",
  "/examples",
  "/ios-app-landing-page",
  "/android-app-landing-page",
  "/app-store-landing-page",
  "/google-play-landing-page",
  "/use-cases/app-launch",
  "/for/indie-makers",
  "/blog",
  "/compare/shipsprint-vs-carrd",
  "/compare/shipsprint-vs-framer",
  "/compare/shipsprint-vs-applaunchflow",
  "/compare/shipsprint-vs-superapp",
  "/tools/privacy-policy-generator",
  "/imprint",
  "/privacy",
  "/terms",
]);

/** Normalizes a trailing slash so `/privacy/` and `/privacy` both match. */
function normalizePath(pathname: string): string {
  if (pathname.length <= 1) return "/";
  const stripped = pathname.replace(/\/+$/, "");
  return stripped || "/";
}

/** True when `pathname` is part of the public marketing surface. */
export function isMarketingPath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  const normalized = normalizePath(pathname);
  return (
    MARKETING_PATHS.has(normalized) ||
    normalized.startsWith("/blog/") ||
    normalized.startsWith("/use-cases/") ||
    normalized.startsWith("/compare/") ||
    normalized.startsWith("/alternatives/") ||
    normalized.startsWith("/best/")
  );
}

/**
 * True when `hostname` serves the application itself (the marketing site),
 * as opposed to a customer subdomain (`app.shipsprint.site`) or a customer
 * custom domain (`myapp.com`). Customer hosts are rewritten to `/site/...` by
 * the proxy but keep their own hostname, so the browser still sees them here.
 *
 * The app-host set mirrors proxy.ts: the root domain, `www.`, and loopback for
 * local/dev. Anything else (including staging hosts in APP_HOSTS) fails closed
 * to "not marketing" — the safe direction, since it means no third-party
 * tracking rather than accidental tracking.
 */
export function isMarketingHost(
  hostname: string | null | undefined,
  rootDomain: string | null | undefined
): boolean {
  if (!hostname) return false;
  const host = hostname.toLowerCase().split(":")[0]!;
  const root = (rootDomain ?? "").toLowerCase().split(":")[0]!;
  if (host === "localhost" || host === "127.0.0.1") return true;
  if (!root) return false;
  return host === root || host === `www.${root}`;
}

/**
 * The single gate the analytics loader uses. Third-party analytics load only
 * when the visitor has consented AND is on the marketing host AND on a
 * marketing path. Fails closed in every other case.
 */
export function shouldTrackAnalytics(opts: {
  hostname: string | null | undefined;
  pathname: string | null | undefined;
  rootDomain: string | null | undefined;
  cookie: string | null | undefined;
}): boolean {
  return (
    hasAnalyticsConsent(opts.cookie) &&
    isMarketingHost(opts.hostname, opts.rootDomain) &&
    isMarketingPath(opts.pathname)
  );
}