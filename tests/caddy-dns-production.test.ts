import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { parseDomainLabels, dnsInstructions } from "@/lib/dns";
import { NextRequest } from "next/server";

// Mock Supabase admin client and rate limiting for Caddy ask route tests
const adminMock = vi.hoisted(() => ({
  from: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => adminMock,
}));

vi.mock("@/lib/rate-limit", () => ({
  rateLimit: vi.fn().mockResolvedValue({ success: true, remaining: 599, reset: 0 }),
  rateLimitHeaders: vi.fn().mockReturnValue({}),
}));

describe("Caddy & DNS Production Verification Suite", () => {
  describe("parseDomainLabels", () => {
    it("correctly identifies standard two-label apex domains", () => {
      expect(parseDomainLabels("example.com")).toEqual({
        isApex: true,
        subdomainLabel: "@",
      });
      expect(parseDomainLabels("myshop.org")).toEqual({
        isApex: true,
        subdomainLabel: "@",
      });
      expect(parseDomainLabels("startup.io")).toEqual({
        isApex: true,
        subdomainLabel: "@",
      });
    });

    it("correctly identifies two-part ccTLD apex domains", () => {
      expect(parseDomainLabels("brand.co.uk")).toEqual({
        isApex: true,
        subdomainLabel: "@",
      });
      expect(parseDomainLabels("app.com.au")).toEqual({
        isApex: true,
        subdomainLabel: "@",
      });
      expect(parseDomainLabels("tech.co.in")).toEqual({
        isApex: true,
        subdomainLabel: "@",
      });
      expect(parseDomainLabels("company.co.jp")).toEqual({
        isApex: true,
        subdomainLabel: "@",
      });
    });

    it("correctly identifies standard subdomains and extracts relative label", () => {
      expect(parseDomainLabels("app.example.com")).toEqual({
        isApex: false,
        subdomainLabel: "app",
      });
      expect(parseDomainLabels("launch.myshop.org")).toEqual({
        isApex: false,
        subdomainLabel: "launch",
      });
      expect(parseDomainLabels("preview.v2.startup.io")).toEqual({
        isApex: false,
        subdomainLabel: "preview.v2",
      });
    });

    it("correctly identifies subdomains on two-part ccTLDs", () => {
      expect(parseDomainLabels("app.brand.co.uk")).toEqual({
        isApex: false,
        subdomainLabel: "app",
      });
      expect(parseDomainLabels("portal.tech.co.in")).toEqual({
        isApex: false,
        subdomainLabel: "portal",
      });
    });
  });

  describe("dnsInstructions", () => {
    const cnameTarget = "cname.shipsprint.site";
    const verifyPrefix = "_shipverify";
    const token = "shipverify=site_123456";

    it("generates CNAME routing instructions for subdomains with relative record name", () => {
      const instructions = dnsInstructions(
        "app.myfitnessapp.com",
        cnameTarget,
        verifyPrefix,
        token
      );

      // Ownership TXT record
      expect(instructions.ownership.type).toBe("TXT");
      expect(instructions.ownership.name).toBe("_shipverify.app.myfitnessapp.com");
      expect(instructions.ownership.value).toBe("shipverify=site_123456");

      // Routing CNAME record
      expect(instructions.routing.type).toBe("CNAME");
      expect(instructions.routing.name).toBe("app");
      expect(instructions.routing.value).toBe("cname.shipsprint.site");
      expect(instructions.routing.note).toContain("app");
    });

    it("generates A/ALIAS routing instructions for apex domains with resolved IPv4", () => {
      const serverIp = "76.76.21.21";
      const instructions = dnsInstructions(
        "myfitnessapp.com",
        cnameTarget,
        verifyPrefix,
        token,
        serverIp
      );

      // Ownership TXT record
      expect(instructions.ownership.type).toBe("TXT");
      expect(instructions.ownership.name).toBe("_shipverify.myfitnessapp.com");
      expect(instructions.ownership.value).toBe("shipverify=site_123456");

      // Routing A record
      expect(instructions.routing.type).toBe("A");
      expect(instructions.routing.name).toBe("@");
      expect(instructions.routing.value).toBe("76.76.21.21");
      expect(instructions.routing.note).toContain("76.76.21.21");
    });

    it("gracefully falls back when server IPv4 is not yet resolved", () => {
      const instructions = dnsInstructions(
        "myfitnessapp.com",
        cnameTarget,
        verifyPrefix,
        token,
        null
      );

      expect(instructions.routing.type).toBe("A");
      expect(instructions.routing.name).toBe("@");
      expect(instructions.routing.value).toBe("cname.shipsprint.site");
      expect(instructions.routing.note).toContain("ALIAS or ANAME");
    });
  });

  describe("/api/caddy/ask TLS authorization", () => {
    beforeEach(() => {
      vi.clearAllMocks();
      process.env.ROOT_DOMAIN = "shipsprint.site";
      process.env.NEXT_PUBLIC_ROOT_DOMAIN = "shipsprint.site";
      process.env.CNAME_TARGET_HOST = "cname.shipsprint.site";
      process.env.APP_HOSTS = "staging.shipsprint.site,preview.shipsprint.site";
      process.env.R2_PUBLIC_DOMAIN = "assets.shipsprint.site";
      // H8a: only explicitly-listed platform hosts are auto-approved.
      process.env.PLATFORM_HOSTS = "";
    });

    it("authorizes ONLY the exact platform hosts unconditionally (root/www/assets)", async () => {
      const { GET } = await import("@/app/api/caddy/ask/route");

      for (const domain of [
        "shipsprint.site",
        "www.shipsprint.site",
        "assets.shipsprint.site",
      ]) {
        const req = new NextRequest(`http://app:3000/api/caddy/ask?domain=${domain}`);
        const res = await GET(req);
        expect(res.status, `platform host ${domain} should be authorized`).toBe(200);
      }
    });

    it("does NOT auto-approve the CNAME target, R2 domain, or APP_HOSTS (H8a)", async () => {
      // These were the H8a hole: any signed-up user could get a cert for them.
      adminMock.from.mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi.fn().mockResolvedValue({ data: null }),
            }),
          }),
        }),
      });

      const { GET } = await import("@/app/api/caddy/ask/route");
      for (const domain of [
        "cname.shipsprint.site",
        "assets.shipsprint.site", // R2_PUBLIC_DOMAIN here; only assets.<root> is platform
        "staging.shipsprint.site",
        "preview.shipsprint.site",
      ]) {
        // assets.shipsprint.site IS assets.<root>, so skip it in the deny list.
        if (domain === "assets.shipsprint.site") continue;
        const req = new NextRequest(`http://app:3000/api/caddy/ask?domain=${domain}`);
        const res = await GET(req);
        expect(res.status, `${domain} must NOT be auto-approved`).toBe(403);
      }
    });

    it("auto-approves an explicit PLATFORM_HOSTS entry", async () => {
      process.env.PLATFORM_HOSTS = "staging.shipsprint.site";
      const { GET } = await import("@/app/api/caddy/ask/route");
      const req = new NextRequest("http://app:3000/api/caddy/ask?domain=staging.shipsprint.site");
      const res = await GET(req);
      expect(res.status).toBe(200);
    });

    it("authorizes registered, PUBLISHED customer subdomains", async () => {
      adminMock.from.mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi.fn().mockResolvedValue({
                data: { id: "site_sub_1", slug: "fitflow", custom_domain: null, status: "published" },
              }),
            }),
          }),
        }),
      });

      const { GET } = await import("@/app/api/caddy/ask/route");
      const req = new NextRequest("http://app:3000/api/caddy/ask?domain=fitflow.shipsprint.site");
      const res = await GET(req);
      expect(res.status).toBe(200);
    });

    it("denies a DRAFT (unpublished) subdomain (H8a)", async () => {
      adminMock.from.mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi.fn().mockResolvedValue({ data: null }),
            }),
          }),
        }),
      });
      const { GET } = await import("@/app/api/caddy/ask/route");
      const req = new NextRequest("http://app:3000/api/caddy/ask?domain=draft.shipsprint.site");
      const res = await GET(req);
      expect(res.status).toBe(403);
    });

    it("authorizes verified published custom domains WITHOUT mutating ssl_status (HIGH-2)", async () => {
      const updateMock = vi.fn().mockReturnValue({
        eq: vi.fn().mockResolvedValue({ data: null, error: null }),
      });

      adminMock.from.mockImplementation((table: string) => {
        if (table === "sites") {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  maybeSingle: vi.fn().mockResolvedValue({
                    data: { id: "site_cust_1", slug: "mybrand", custom_domain: "mybrand.com", status: "published" },
                  }),
                }),
              }),
            }),
          };
        }
        if (table === "domain_verifications") {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                maybeSingle: vi.fn().mockResolvedValue({
                  data: { status: "active" },
                }),
              }),
            }),
            update: updateMock,
          };
        }
        return {};
      });

      const { GET } = await import("@/app/api/caddy/ask/route");
      const req = new NextRequest("http://app:3000/api/caddy/ask?domain=mybrand.com");
      const res = await GET(req);
      expect(res.status).toBe(200);
      expect(updateMock).not.toHaveBeenCalled();
    });

    it("denies custom domains whose domain_verifications TXT ownership is not verified (HIGH-2)", async () => {
      for (const status of ["pending_dns", "failed", null]) {
        adminMock.from.mockImplementation((table: string) => {
          if (table === "sites") {
            return {
              select: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  eq: vi.fn().mockReturnValue({
                    maybeSingle: vi.fn().mockResolvedValue({
                      data: { id: "site_unverified", slug: "unv", custom_domain: "unverified.com", status: "published" },
                    }),
                  }),
                }),
              }),
            };
          }
          if (table === "domain_verifications") {
            return {
              select: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  maybeSingle: vi.fn().mockResolvedValue({
                    data: status ? { status } : null,
                  }),
                }),
              }),
            };
          }
          return {};
        });

        const { GET } = await import("@/app/api/caddy/ask/route");
        const req = new NextRequest("http://app:3000/api/caddy/ask?domain=unverified.com");
        const res = await GET(req);
        expect(res.status, `status=${String(status)} must be denied`).toBe(403);
      }
    });

    it("rejects proxied requests carrying X-Forwarded-For or X-Forwarded-Host and enforces CADDY_ASK_SECRET (HIGH-2)", async () => {
      const { GET } = await import("@/app/api/caddy/ask/route");

      const forwarded = new NextRequest("http://app:3000/api/caddy/ask?domain=shipsprint.site", {
        headers: { "x-forwarded-for": "1.2.3.4" },
      });
      expect((await GET(forwarded)).status).toBe(403);

      const forwardedHost = new NextRequest("http://app:3000/api/caddy/ask?domain=shipsprint.site", {
        headers: { "x-forwarded-host": "shipsprint.site" },
      });
      expect((await GET(forwardedHost)).status).toBe(403);

      process.env.CADDY_ASK_SECRET = "super-secret-ask-token";
      try {
        const missingToken = new NextRequest("http://app:3000/api/caddy/ask?domain=shipsprint.site");
        expect((await GET(missingToken)).status).toBe(403);

        const wrongToken = new NextRequest(
          "http://app:3000/api/caddy/ask?domain=shipsprint.site&token=wrong"
        );
        expect((await GET(wrongToken)).status).toBe(403);

        const validQueryToken = new NextRequest(
          "http://app:3000/api/caddy/ask?domain=shipsprint.site&token=super-secret-ask-token"
        );
        expect((await GET(validQueryToken)).status).toBe(200);
      } finally {
        delete process.env.CADDY_ASK_SECRET;
      }
    });

    it("rate-limits per normalized domain rather than a shared unknown client bucket (HIGH-2)", async () => {
      const { rateLimit } = await import("@/lib/rate-limit");
      const { GET } = await import("@/app/api/caddy/ask/route");

      const req = new NextRequest("http://app:3000/api/caddy/ask?domain=MYBRAND.COM");
      adminMock.from.mockImplementation((table: string) => {
        if (table === "sites") {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  maybeSingle: vi.fn().mockResolvedValue({ data: null }),
                }),
              }),
            }),
          };
        }
        return {};
      });

      await GET(req);
      expect(rateLimit).toHaveBeenCalledWith(
        expect.objectContaining({
          identifier: "mybrand.com",
          bucket: "caddy-ask-domain",
        })
      );
    });

    it("denies unknown and unverified domains", async () => {
      adminMock.from.mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi.fn().mockResolvedValue({ data: null }),
            }),
          }),
        }),
      });

      const { GET } = await import("@/app/api/caddy/ask/route");
      const req = new NextRequest("http://app:3000/api/caddy/ask?domain=malicious-attacker.com");
      const res = await GET(req);
      expect(res.status).toBe(403);
    });

    it("denies requests with empty or missing domain parameter", async () => {
      const { GET } = await import("@/app/api/caddy/ask/route");
      const req = new NextRequest("http://app:3000/api/caddy/ask");
      const res = await GET(req);
      expect(res.status).toBe(403);
    });
  });

  describe("Caddyfile Production Configuration Guard", () => {
    it("ensures on_demand_tls does not contain removed interval or burst options (Caddy 2.8+)", async () => {
      const fs = await import("fs");
      const path = await import("path");
      const caddyfilePath = path.resolve(process.cwd(), "infra/Caddyfile");
      const caddyfileContent = fs.readFileSync(caddyfilePath, "utf-8");

      // Caddy 2.8+ / 2.10+ fatal syntax errors
      expect(caddyfileContent).not.toMatch(/on_demand_tls\s*{[^}]*\binterval\b/);
      expect(caddyfileContent).not.toMatch(/on_demand_tls\s*{[^}]*\bburst\b/);

      // Must configure the ask endpoint for TLS authorization
      expect(caddyfileContent).toMatch(/ask\s+http:\/\/app:3000\/api\/caddy\/ask/);

      // Must include wildcard DNS-01 for subdomains and on-demand block for custom domains
      expect(caddyfileContent).toContain("tls {\n\t\tdns cloudflare {$CF_API_TOKEN}\n\t}");
      expect(caddyfileContent).toContain("on_demand");
    });

    it("applies request-body limits and proxy timeouts (H8b)", async () => {
      const fs = await import("fs");
      const path = await import("path");
      const caddy = fs.readFileSync(path.resolve(process.cwd(), "infra/Caddyfile"), "utf-8");
      expect(caddy).toMatch(/request_body\s*{\s*max_size\s+10MB\s*}/);
      expect(caddy).toMatch(/read_timeout\s+30s/);
      expect(caddy).toMatch(/write_timeout\s+30s/);
    });

    it("delegates per-request nonce CSP to Next.js proxy without conflicting static CSP in Caddyfile (H8c)", async () => {
      const fs = await import("fs");
      const path = await import("path");
      const caddy = fs.readFileSync(path.resolve(process.cwd(), "infra/Caddyfile"), "utf-8");
      const proxySrc = fs.readFileSync(path.resolve(process.cwd(), "proxy.ts"), "utf-8");

      // Static script-src without a nonce breaks Next.js 16 hydration; Caddy
      // must not override proxy.ts's dynamic per-request nonce CSP.
      expect(caddy).not.toMatch(/^\s*header\s+Content-Security-Policy\b/m);
      expect(caddy).not.toMatch(/unsafe-eval/);

      expect(proxySrc).toContain("buildCsp");
      expect(proxySrc).toContain("generateCspNonce");
    });

    it("preserves immutable caching for /_next/static/* and /_next/image* in Caddyfile", async () => {
      const fs = await import("fs");
      const path = await import("path");
      const caddy = fs.readFileSync(path.resolve(process.cwd(), "infra/Caddyfile"), "utf-8");
      expect(caddy).toMatch(/@dynamic\s+not\s+path\s+[^\n]*\/_next\/static\/\*/);
      expect(caddy).toMatch(/@dynamic\s+not\s+path\s+[^\n]*\/_next\/image\*/);
      expect(caddy).toMatch(/header\s+@dynamic\s+Cache-Control/);
      expect(caddy).not.toMatch(/\(no_cache\)\s*\{\s*header\s+Cache-Control/);
    });

    it("blocks /api/caddy/ask from public proxy blocks in Caddyfile (HIGH-2)", async () => {
      const fs = await import("fs");
      const path = await import("path");
      const caddy = fs.readFileSync(path.resolve(process.cwd(), "infra/Caddyfile"), "utf-8");
      expect(caddy).toMatch(/@internal_ask\s+path\s+\/api\/caddy\/ask\s+\/api\/caddy\/ask\/\*/);
      expect(caddy).toMatch(/respond\s+@internal_ask\s+403/);
    });
  });
});

