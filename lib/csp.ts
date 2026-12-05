/**
 * Content-Security-Policy construction (H8 + per-request nonces).
 *
 * The policy is defined once here and emitted per request by `proxy.ts` with a
 * fresh cryptographic nonce (`x-nonce` + `Content-Security-Policy` request and
 * response headers). Next.js 16 reads the nonce during dynamic SSR and attaches
 * it automatically to framework bundles, chunks, RSC hydration inline scripts,
 * and `<Script nonce={nonce}>` tags.
 *
 * Hardening goals:
 *   - Production `script-src` never includes `'unsafe-inline'` or `'unsafe-eval'`.
 *     Execution relies on `'nonce-<value>' 'strict-dynamic'` (with `'self'` and
 *     explicit analytics hosts on marketing for CSP Level 2 fallback).
 *   - `'unsafe-eval'` is permitted ONLY in `development` (`isDev: true`) for
 *     React dev stack reconstruction, per Next.js 16 CSP guidance.
 *   - `style-src 'self' 'unsafe-inline'` is preserved because React `style={{}}`
 *     attributes (`style-src-attr`) and Next.js inline styles require it; adding
 *     a nonce to `style-src` would disable `'unsafe-inline'` and break styles.
 *   - `frame-ancestors 'none'` + `X-Frame-Options: DENY` block clickjacking.
 *   - `object-src 'none'` blocks legacy plugin execution.
 *   - `connect-src` on `"customer"` is locked strictly to `'self'` (H4);
 *     `"marketing"` allows `'self'`, the configured Supabase origin, and the
 *     consent-gated marketing analytics origins.
 */

/** Third-party origins the marketing surface may load/exfiltrate to (post-consent). */
const MARKETING_ANALYTICS_ORIGINS = [
  "https://www.googletagmanager.com",
  "https://www.google-analytics.com",
  "https://*.google-analytics.com",
  "https://*.analytics.google.com",
  "https://minilytics.chaursiajatin7.workers.dev",
];

export type Surface = "marketing" | "marketing-static" | "customer";

export interface BuildCspOptions {
  nonce?: string;
  isDev?: boolean;
  supabaseOrigin?: string | null;
}

/**
 * Generates a fresh 128-bit cryptographic nonce encoded as standard Base64.
 * Compatible with Edge, Node, and browser Web Crypto runtimes.
 */
export function generateCspNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

function normalizeHttpOrigin(candidate: string | null | undefined): string | null {
  if (!candidate) return null;
  try {
    const parsed = new URL(candidate.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

/**
 * Builds a CSP string for a surface.
 *
 * `marketing` uses per-request nonces for dynamic auth/dashboard routes.
 * `marketing-static` is used only on public ISR-cacheable marketing pages
 * (zero session cookies or user-generated HTML) so edge/CDN caching works
 * without stale per-request nonces blocking Next.js RSC hydration.
 * `customer` is locked to same-origin with per-request nonces.
 */
export function buildCsp(surface: Surface, options: BuildCspOptions = {}): string {
  const { nonce, isDev = false, supabaseOrigin } = options;

  const scriptSrc = ["'self'"];
  if (surface === "marketing-static") {
    scriptSrc.push("'unsafe-inline'");
  } else if (nonce) {
    scriptSrc.push(`'nonce-${nonce}'`, "'strict-dynamic'");
  }
  if (isDev) {
    scriptSrc.push("'unsafe-eval'");
  }

  const connectSrc = ["'self'"];
  const frameSrc = ["'self'"];

  if (surface === "marketing" || surface === "marketing-static") {
    const resolvedSupabase = normalizeHttpOrigin(
      supabaseOrigin !== undefined
        ? supabaseOrigin
        : process.env.NEXT_PUBLIC_SUPABASE_URL
    );
    if (resolvedSupabase) {
      connectSrc.push(resolvedSupabase);
    }

    scriptSrc.push(
      "https://www.googletagmanager.com",
      "https://minilytics.chaursiajatin7.workers.dev"
    );
    connectSrc.push(...MARKETING_ANALYTICS_ORIGINS);
    frameSrc.push("https://www.googletagmanager.com");
  }

  return [
    "default-src 'self'",
    "img-src 'self' data: blob: https:",
    "style-src 'self' 'unsafe-inline'",
    `script-src ${scriptSrc.join(" ")}`,
    "font-src 'self' data:",
    `connect-src ${connectSrc.join(" ")}`,
    `frame-src ${frameSrc.join(" ")}`,
    "object-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self' https:",
  ].join("; ");
}
