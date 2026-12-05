import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mockGetUser = vi.fn();
const mockAdminFrom = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: {
      getUser: mockGetUser,
    },
  })),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: vi.fn(() => ({
    from: mockAdminFrom,
  })),
}));

vi.mock("@/lib/rate-limit", () => ({
  rateLimit: vi.fn(async () => ({
    success: true,
    limit: 5,
    remaining: 4,
    resetAt: Date.now() + 60_000,
  })),
  rateLimitHeaders: vi.fn(() => ({})),
}));

vi.mock("@/lib/env", () => ({
  optionalEnv: vi.fn(() => ({
    ROOT_DOMAIN: "shipsprint.site",
    CNAME_TARGET_HOST: "cname.shipsprint.site",
    DOMAIN_VERIFY_PREFIX: "_shipverify",
  })),
}));

vi.mock("@/lib/dns", () => ({
  resolveTxt: vi.fn(async () => ({ ok: false, values: [] })),
  resolveCname: vi.fn(async () => ({ ok: false, values: [] })),
  resolveARecord: vi.fn(async () => ({ ok: false, values: [] })),
  dnsInstructions: vi.fn(() => ({ records: [] })),
}));

vi.mock("@/lib/logger", () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    exception: vi.fn(),
  },
}));

import { POST } from "@/app/api/domains/route";

function setupAdminMock(options: {
  plansRelation: unknown;
  siteUpdateError?: { code: string; message?: string } | null;
}) {
  mockAdminFrom.mockImplementation((table: string) => {
    if (table === "profiles") {
      return {
        select: () => ({
          eq: () => ({
            single: async () => ({
              data: { plan_id: "basic", plans: options.plansRelation },
              error: null,
            }),
          }),
        }),
      };
    }

    if (table === "sites") {
      return {
        select: () => ({
          eq: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: { id: "site_123", custom_domain: null, user_id: "user_1" },
                error: null,
              }),
            }),
            neq: () => ({
              maybeSingle: async () => ({ data: null, error: null }),
            }),
          }),
        }),
        update: () => ({
          eq: () => ({
            eq: async () => ({ error: options.siteUpdateError ?? null }),
          }),
        }),
      };
    }

    if (table === "domain_verifications") {
      return {
        upsert: async () => ({ error: null }),
        update: () => ({
          eq: async () => ({ error: null }),
        }),
      };
    }

    if (table === "audit_log") {
      return {
        insert: async () => ({ error: null }),
      };
    }

    throw new Error(`Unexpected table: ${table}`);
  });
}

function makePostRequest(domain = "example.com") {
  return new NextRequest("http://localhost:3000/api/domains", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      site_id: "11111111-1111-4111-8111-111111111111",
      domain,
    }),
  });
}

describe("CRIT-1 — POST /api/domains plans embed normalization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user_1", email: "founder@example.com" } },
    });
  });

  it("allows Basic/Pro users when PostgREST returns profile.plans as an object", async () => {
    setupAdminMock({ plansRelation: { has_custom_domain: true } });

    const res = await POST(makePostRequest("myapp.example.com"));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.domain).toBe("myapp.example.com");
  });

  it("also allows Basic/Pro users when profile.plans is returned as a 1-element array", async () => {
    setupAdminMock({ plansRelation: [{ has_custom_domain: true }] });

    const res = await POST(makePostRequest("myapp.example.com"));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
  });

  it("rejects Free users (has_custom_domain: false) with 403 and Basic/Pro upgrade message", async () => {
    setupAdminMock({ plansRelation: { has_custom_domain: false } });

    const res = await POST(makePostRequest("myapp.example.com"));
    const body = await res.json();

    expect(res.status).toBe(403);
    expect(body.error).toContain("Basic or Pro");
  });

  it("maps PostgreSQL 42501 trigger denial to 403 with Basic/Pro message", async () => {
    setupAdminMock({
      plansRelation: { has_custom_domain: true },
      siteUpdateError: { code: "42501", message: "Custom domains require a Basic or Pro plan" },
    });

    const res = await POST(makePostRequest("myapp.example.com"));
    const body = await res.json();

    expect(res.status).toBe(403);
    expect(body.error).toContain("Basic or Pro");
  });
});
