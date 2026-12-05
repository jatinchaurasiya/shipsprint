import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildCsp } from "@/lib/csp";

/**
 * H8 regression guard — edge hardening.
 *
 * The audit found: (a) the on-demand TLS allow-list auto-approved the CNAME
 * target, R2 domain, and every APP_HOSTS entry without an ownership check;
 * (b) the :443 block had no body limit / timeouts; (c) CSP existed only on the
 * :443 block and included 'unsafe-eval'; (d) no container hardening.
 *
 * The caddy/ask behaviour is covered in caddy-dns-production.test.ts; this file
 * covers the CSP builder and the compose hardening, which are otherwise only
 * exercised by a running Caddy/Docker.
 */

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");

describe("H8 — buildCsp()", () => {
  const marketing = buildCsp("marketing");
  const customer = buildCsp("customer");

  it("never includes 'unsafe-eval'", () => {
    expect(marketing).not.toMatch(/unsafe-eval/);
    expect(customer).not.toMatch(/unsafe-eval/);
  });

  it("locks scripts to 'self' (plus analytics on marketing only)", () => {
    // No inline script on either surface.
    expect(marketing).toMatch(/script-src 'self'/);
    expect(customer).toMatch(/script-src 'self'/);
    expect(customer).not.toMatch(/script-src[^;]*googletagmanager/);
    // Marketing may load GTM + Minilytics scripts (consent-gated, H4).
    expect(marketing).toMatch(/script-src[^;]*googletagmanager/);
    expect(marketing).toMatch(/script-src[^;]*minilytics/);
  });

  it("blocks framing on every surface", () => {
    expect(marketing).toMatch(/frame-ancestors 'none'/);
    expect(customer).toMatch(/frame-ancestors 'none'/);
  });

  it("does not allow ShipSprint analytics on customer surfaces", () => {
    expect(customer).not.toMatch(/googletagmanager|google-analytics|minilytics/);
  });

  it("keeps 'unsafe-inline' for styles only (Next injects inline styles)", () => {
    expect(marketing).toMatch(/style-src 'self' 'unsafe-inline'/);
    expect(customer).toMatch(/style-src 'self' 'unsafe-inline'/);
  });
});

describe("H8 — Caddyfile mirrors the CSP builder", () => {
  const caddy = read("infra/Caddyfile");

  it("contains the exact marketing CSP string", () => {
    expect(caddy).toContain(buildCsp("marketing"));
  });

  it("contains the exact customer CSP string", () => {
    expect(caddy).toContain(buildCsp("customer"));
  });
});

describe("H8 — container hardening in docker-compose.yml", () => {
  const compose = read("docker-compose.yml");

  it("drops all capabilities and forbids privilege escalation on every service", () => {
    // Three services, each with cap_drop ALL + no-new-privileges.
    const capDrops = compose.match(/cap_drop:\s*\n\s*-\s*ALL/g) ?? [];
    const noNewPriv = compose.match(/no-new-privileges:true/g) ?? [];
    expect(capDrops.length).toBeGreaterThanOrEqual(3);
    expect(noNewPriv.length).toBeGreaterThanOrEqual(3);
  });

  it("runs services with resource and log limits and a read-only FS where safe", () => {
    // read_only is applied to redis (which writes nothing); app/caddy keep a
    // writable root FS for runtime cache paths but still drop all caps.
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
    // The official entrypoint starts as root and execs `setpriv` to drop to
    // redis. With cap_drop: ALL that fails with exit 127, so Redis must start
    // as the redis user directly. This regression took the edge down once:
    // unhealthy Redis aborted `compose up` before Caddy was started.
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