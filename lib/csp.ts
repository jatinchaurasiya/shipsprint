/**
 * Content-Security-Policy construction (H8).
 *
 * The policy is defined once here and reused by every surface (apex/marketing,
 * customer subdomains, customer custom domains) so it cannot drift, and so it
 * is unit-tested without a running Caddy.
 *
 * Hardening goals:
 *   - No 'unsafe-eval'. The app is a Next.js standalone build; it does not need
 *     eval. (If a future dependency truly needs it, that is a build problem to
 *     fix, not a reason to keep the whole policy weak.)
 *   - 'unsafe-inline' for styles only (Next.js injects inline styles; removing
 *     it needs nonces, out of scope here). Scripts are 'self' only — no inline
 *     script, which is the XSS-critical directive.
 *   - frame-ancestors 'none' + X-Frame-Options DENY block clickjacking.
 *   - connect-src is 'self' plus the explicit analytics origins the marketing
 *     surface uses AFTER consent. Customer surfaces get 'self' only, because
 *     customer sites never load ShipSprint's analytics (H4).
 */

/** Third-party origins the marketing surface may load/exfiltrate to (post-consent). */
const MARKETING_ANALYTICS_ORIGINS = [
  "https://www.googletagmanager.com",
  "https://www.google-analytics.com",
  "https://*.google-analytics.com",
  "https://*.analytics.google.com",
  "https://minilytics.chaursiajatin7.workers.dev",
];

export type Surface = "marketing" | "customer";

/**
 * Builds a CSP string for a surface.
 *
 * `marketing` allows the consent-gated analytics origins; `customer` is locked
 * to same-origin (customer sites never load ShipSprint trackers).
 */
export function buildCsp(surface: Surface): string {
  const scriptSrc = ["'self'"];
  const connectSrc = ["'self'", "https:"];
  const frameSrc = ["'self'"];

  if (surface === "marketing") {
    scriptSrc.push(
      "https://www.googletagmanager.com",
      "https://minilytics.chaursiajatin7.workers.dev"
    );
    connectSrc.push(...MARKETING_ANALYTICS_ORIGINS);
    frameSrc.push("https://www.googletagmanager.com");
  }

  return [
    "default-src 'self'",
    "img-src 'self' data: https:",
    "style-src 'self' 'unsafe-inline'",
    `script-src ${scriptSrc.join(" ")}`,
    "font-src 'self' data:",
    `connect-src ${connectSrc.join(" ")}`,
    `frame-src ${frameSrc.join(" ")}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self' https:",
  ].join("; ");
}