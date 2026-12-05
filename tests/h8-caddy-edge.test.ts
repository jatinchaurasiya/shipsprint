import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildCsp, generateCspNonce } from "@/lib/csp";

/**
 * H8 regression guard — edge hardening & per-request nonce CSP.
 *
 * The production audit found that static `script-src 'self'` in Caddyfile
 * blocked Next.js 16 App Router inline RSC hydration scripts (`self.__next_f`)
 * across /signup and all SSR/static pages. CSP is now generated per request
 * in proxy.ts via buildCsp() with a cryptographic nonce and forwarded via
 * `x-nonce` + `Content-Security-Policy`, while Caddy omits any static CSP
 * header so browsers do not enforce a conflicting nonce-less intersection.
 */

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");

describe("H8 — generateCspNonce() & buildCsp()", () => {
  const nonce = generateCspNonce();
  const marketing = buildCsp("marketing", {
    nonce,
    supabaseOrigin: "https://example.supabase.co",
  });
  const customer = buildCsp("customer", { nonce });

  it("generates unique 128-bit base64 nonces", () => {
    const a = generateCspNonce();
    const b = generateCspNonce();
    expect(a).not.toBe(b);
    expect(a).toMatch(/^[A-Za-z0-9+/=]{22,24}$/);
  });

  it("never includes 'unsafe-eval' in production", () => {
    expect(marketing).not.toMatch(/unsafe-eval/);
    expect(customer).not.toMatch(/unsafe-eval/);
  });

  it("only enables 'unsafe-eval' when isDev is true", () => {
    const devPolicy = buildCsp("marketing", { nonce, isDev: true });
    expect(devPolicy).toMatch(/script-src[^;]*'unsafe-eval'/);
  });

  it("enforces nonce + strict-dynamic on scripts without 'unsafe-inline'", () => {
    expect(marketing).toContain(`'nonce-${nonce}'`);
    expect(marketing).toContain("'strict-dynamic'");
    expect(marketing).not.toMatch(/script-src[^;]*'unsafe-inline'/);

    expect(customer).toContain(`'nonce-${nonce}'`);
    expect(customer).toContain("'strict-dynamic'");
    expect(customer).not.toMatch(/script-src[^;]*'unsafe-inline'/);
    expect(customer).not.toMatch(/script-src[^;]*googletagmanager/);

    expect(marketing).toMatch(/script-src[^;]*googletagmanager/);
    expect(marketing).toMatch(/script-src[^;]*minilytics/);
  });

  it("locks customer connect-src strictly to 'self' and allows Supabase on marketing", () => {
    expect(customer).toMatch(/connect-src 'self';/);
    expect(marketing).toMatch(/connect-src 'self' https:\/\/example\.supabase\.co/);
  });

  it("blocks framing and legacy plugin objects on every surface", () => {
    expect(marketing).toMatch(/frame-ancestors 'none'/);
    expect(customer).toMatch(/frame-ancestors 'none'/);
    expect(marketing).toMatch(/object-src 'none'/);
    expect(customer).toMatch(/object-src 'none'/);
  });

  it("does not allow ShipSprint analytics on customer surfaces", () => {
    expect(customer).not.toMatch(/googletagmanager|google-analytics|minilytics/);
  });

  it("keeps 'unsafe-inline' for styles only (Next & React inline style attributes)", () => {
    expect(marketing).toMatch(/style-src 'self' 'unsafe-inline'/);
    expect(customer).toMatch(/style-src 'self' 'unsafe-inline'/);
  });
});

describe("H8 — proxy.ts and Caddyfile CSP boundary", () => {
  const caddy = read("infra/Caddyfile");
  const proxySrc = read("proxy.ts");
  const layoutSrc = read("app/layout.tsx");
  const authLayoutSrc = read("app/(auth)/layout.tsx");

  it("Caddyfile does not emit a conflicting static Content-Security-Policy header", () => {
    expect(caddy).not.toMatch(/^\s*header\s+Content-Security-Policy\b/m);
  });

  it("Caddyfile enforces no_cache on auth/dashboard/API routes while excluding static assets and public marketing pages", () => {
    const noCacheBlock = caddy.match(/\(no_cache\)\s*\{[\s\S]*?\n\}/);
    expect(noCacheBlock, "no_cache snippet must exist").not.toBeNull();
    const snippet = noCacheBlock![0];
    expect(snippet).toMatch(/@dynamic\s+not\s+path\s+[^\n]*\/_next\/static\/\*/);
    expect(snippet).toMatch(/@dynamic\s+not\s+path\s+[^\n]*\/_next\/image\*/);
    expect(snippet).toMatch(/@dynamic\s+not\s+path\s+[^\n]*\/uploads\/\*/);
    expect(snippet).toMatch(/@dynamic\s+not\s+path\s+[^\n]*\s\/\s[^\n]*\/imprint/);
    expect(snippet).toMatch(/header\s+@dynamic\s+Cache-Control\s+"no-store,\s*no-cache,\s*must-revalidate"/);
  });

  it("proxy.ts injects per-request x-nonce and Content-Security-Policy via buildCsp for dynamic surfaces", () => {
    expect(proxySrc).toContain("generateCspNonce");
    expect(proxySrc).toContain("buildCsp");
    expect(proxySrc).toContain('"x-nonce"');
    expect(proxySrc).toContain('"Content-Security-Policy"');
  });

  it("RootLayout stays ISR-friendly while AuthLayout opts auth routes into dynamic nonce rendering", () => {
    expect(layoutSrc).not.toContain("headers()");
    expect(layoutSrc).toContain("<AnalyticsConsent");
    expect(authLayoutSrc).toContain("headers()");
  });
});

describe("H8 — container hardening in docker-compose.yml", () => {
  const compose = read("docker-compose.yml");

  it("drops all capabilities and forbids privilege escalation on every service", () => {
    const capDrops = compose.match(/cap_drop:\s*\n\s*-\s*ALL/g) ?? [];
    const noNewPriv = compose.match(/no-new-privileges:true/g) ?? [];
    expect(capDrops.length).toBeGreaterThanOrEqual(3);
    expect(noNewPriv.length).toBeGreaterThanOrEqual(3);
  });

  it("runs services with resource and log limits and a read-only FS where safe", () => {
    expect(compose).toMatch(/read_only:\s*true/);
    expect(compose).toMatch(/mem_limit:/);
    expect(compose).toMatch(/cpus:/);
    expect(compose).toMatch(/max-size:\s*"10m"/);
    expect(compose).toMatch(/max-file:\s*"3"/);
  });

  it("grants Caddy only the privileged-port bind capability", () => {
    expect(compose).toMatch(/cap_add:\s*\n\s*-\s*NET_BIND_SERVICE/);
  });

  it("runs Redis as its unprivileged user (CAP_SETUID is dropped)", () => {
    const redis = compose.slice(
      compose.indexOf("  redis:"),
      compose.indexOf("\nvolumes:"),
    );
    expect(redis).toMatch(/user:\s*["']?redis["']?/);
    expect(redis).toMatch(/cap_drop:\s*\n\s*-\s*ALL/);
  });

  it("wires the explicit PLATFORM_HOSTS allow-list (H8a)", () => {
    expect(compose).toMatch(/PLATFORM_HOSTS:\s*\$\{PLATFORM_HOSTS:-/);
  });
});
