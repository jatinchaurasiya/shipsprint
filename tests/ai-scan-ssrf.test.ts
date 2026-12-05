import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("server-only", () => ({}));

const { lookupMock, mockGetUser, mockFrom, mockFetch } = vi.hoisted(() => ({
  lookupMock: vi.fn(),
  mockGetUser: vi.fn(),
  mockFrom: vi.fn(),
  mockFetch: vi.fn(),
}));

vi.mock("node:dns/promises", () => ({
  lookup: lookupMock,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: { getUser: mockGetUser },
    from: mockFrom,
  })),
}));

vi.mock("@/lib/rate-limit", () => ({
  rateLimit: vi.fn(async () => ({
    success: true,
    limit: 10,
    remaining: 9,
    resetAt: Date.now() + 60_000,
  })),
  rateLimitHeaders: vi.fn(() => ({})),
}));

vi.mock("@/lib/logger", () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    exception: vi.fn(),
  },
}));

import { assertPublicHostname, isBlockedIp } from "@/lib/ssrf";
import { POST } from "@/app/api/sites/[id]/ai-discovery/scan/route";

function setupSupabaseForScan(options: {
  customDomain: string | null;
  verificationStatus: string | null;
  siteStatus?: "published" | "draft";
}) {
  mockFrom.mockImplementation((table: string) => {
    if (table === "sites") {
      return {
        select: () => ({
          eq: () => ({
            eq: () => ({
              single: async () => ({
                data: {
                  id: "22222222-2222-4222-8222-222222222222",
                  user_id: "user_pro_1",
                  slug: "focusflow",
                  custom_domain: options.customDomain,
                  status: options.siteStatus ?? "published",
                  content: {
                    brand: { name: "FocusFlow" },
                    hero: {
                      app_name: "FocusFlow",
                      badge_text: "v1",
                      header: "Focus better",
                      short_description: "Deep work timer",
                    },
                    features: [],
                    store_links: {},
                    screenshots: [],
                    footer: {
                      brand_name: "FocusFlow",
                      legal_links: [],
                      contact_email: "",
                    },
                  },
                },
                error: null,
              }),
            }),
          }),
        }),
        update: () => ({
          eq: async () => ({ error: null }),
        }),
      };
    }

    if (table === "profiles") {
      return {
        select: () => ({
          eq: () => ({
            single: async () => ({
              data: {
                plan_id: "pro",
                plans: {
                  id: "pro",
                  has_ai_discovery: true,
                },
              },
              error: null,
            }),
          }),
        }),
      };
    }

    if (table === "domain_verifications") {
      return {
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: options.verificationStatus
                ? { status: options.verificationStatus }
                : null,
              error: null,
            }),
          }),
        }),
      };
    }

    throw new Error(`Unexpected table ${table}`);
  });
}

describe("HIGH-3 — SSRF CIDR filtering & hostname validation", () => {
  it("blocks private, loopback, link-local, CGNAT, ULA, and IPv4-mapped IPv6 addresses", () => {
    for (const blocked of [
      "127.0.0.1",
      "127.255.0.1",
      "10.0.0.5",
      "172.16.0.1",
      "172.31.255.254",
      "192.168.1.10",
      "169.254.169.254",
      "100.64.0.1",
      "0.0.0.0",
      "::1",
      "::",
      "fc00::1",
      "fd12:3456:789a::1",
      "fe80::1",
      "::ffff:127.0.0.1",
      "::ffff:169.254.169.254",
      "::ffff:7f00:1",
    ]) {
      expect(isBlockedIp(blocked), `${blocked} must be blocked`).toBe(true);
    }
  });

  it("allows globally routable IPv4 and IPv6 addresses", () => {
    for (const safe of ["1.1.1.1", "8.8.8.8", "93.184.216.34", "2606:4700:4700::1111"]) {
      expect(isBlockedIp(safe), `${safe} must be allowed`).toBe(false);
    }
  });

  it("assertPublicHostname rejects internal hostnames and private DNS answers", async () => {
    const bare = await assertPublicHostname("redis", async () => [
      { address: "172.18.0.3", family: 4 },
    ]);
    expect(bare.ok).toBe(false);

    const internal = await assertPublicHostname("metadata.google.internal", async () => [
      { address: "169.254.169.254", family: 4 },
    ]);
    expect(internal.ok).toBe(false);

    const rebindPrivate = await assertPublicHostname("evil.example.com", async () => [
      { address: "93.184.216.34", family: 4 },
      { address: "10.0.0.1", family: 4 },
    ]);
    expect(rebindPrivate.ok).toBe(false);

    const valid = await assertPublicHostname("mybrand.com", async () => [
      { address: "93.184.216.34", family: 4 },
    ]);
    expect(valid).toEqual({ ok: true, addresses: ["93.184.216.34"] });
  });
});

describe("HIGH-3 — POST /api/sites/[id]/ai-discovery/scan SSRF & fetch hardening", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({ data: { user: { id: "user_pro_1" } } });
    vi.stubGlobal("fetch", mockFetch);
  });

  it("refuses to scan an unverified custom domain (pending_dns) before making any fetch", async () => {
    setupSupabaseForScan({
      customDomain: "evil-target.com",
      verificationStatus: "pending_dns",
    });

    const req = new NextRequest("http://localhost:3000/api/sites/22222222-2222-4222-8222-222222222222/ai-discovery/scan", {
      method: "POST",
    });
    const res = await POST(req, { params: Promise.resolve({ id: "22222222-2222-4222-8222-222222222222" }) });

    expect(res.status).toBe(403);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("blocks custom domains whose DNS resolves to loopback or metadata IPs", async () => {
    setupSupabaseForScan({
      customDomain: "rebind.example.com",
      verificationStatus: "active",
    });
    lookupMock.mockResolvedValue([{ address: "169.254.169.254", family: 4 }]);

    const req = new NextRequest("http://localhost:3000/api/sites/22222222-2222-4222-8222-222222222222/ai-discovery/scan", {
      method: "POST",
    });
    const res = await POST(req, { params: Promise.resolve({ id: "22222222-2222-4222-8222-222222222222" }) });

    expect(res.status).toBe(400);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("runs all 3 fetches concurrently with redirect: 'error' and AbortSignal timeout", async () => {
    setupSupabaseForScan({
      customDomain: "mybrand.com",
      verificationStatus: "active",
    });
    lookupMock.mockResolvedValue([{ address: "93.184.216.34", family: 4 }]);
    mockFetch.mockResolvedValue(new Response("ok", { status: 200 }));

    const req = new NextRequest("http://localhost:3000/api/sites/22222222-2222-4222-8222-222222222222/ai-discovery/scan", {
      method: "POST",
    });
    const res = await POST(req, { params: Promise.resolve({ id: "22222222-2222-4222-8222-222222222222" }) });

    expect(res.status).toBe(200);
    expect(mockFetch).toHaveBeenCalledTimes(3);

    const calledUrls = mockFetch.mock.calls.map((c) => c[0]);
    expect(calledUrls).toEqual([
      "https://mybrand.com",
      "https://mybrand.com/robots.txt",
      "https://mybrand.com/sitemap.xml",
    ]);

    for (const [, init] of mockFetch.mock.calls) {
      const opts = init as RequestInit;
      expect(opts.redirect).toBe("error");
      expect(opts.signal).toBeInstanceOf(AbortSignal);
    }
  });
});
