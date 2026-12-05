import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";

vi.mock("server-only", () => ({}));

// --- Shared Mocks ---
const mockGetUser = vi.fn();
const mockFrom = vi.fn();
const mockAdminFrom = vi.fn();
const mockUnwrap = vi.fn();

vi.mock("@/lib/supabase/server", async () => {
  const plans = await import("@/lib/plans");
  return {
    createClient: vi.fn(async () => ({
      auth: { getUser: mockGetUser },
      from: mockFrom,
    })),
    extractPlan: (profile: { plans?: unknown } | null) =>
      plans.extractPlanFromRelation(
        profile?.plans as Parameters<typeof plans.extractPlanFromRelation>[0]
      ) ?? plans.FREE_PLAN,
  };
});

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: vi.fn(() => ({
    from: mockAdminFrom,
  })),
}));

vi.mock("@/lib/billing/dodo", () => ({
  getDodoClient: () => ({
    webhooks: { unwrap: mockUnwrap },
    subscriptions: { retrieve: vi.fn() },
  }),
}));

vi.mock("@/lib/env", () => ({
  env: {
    DODO_PAYMENTS_WEBHOOK_KEY: "whsec_test",
    NEXT_PUBLIC_ROOT_DOMAIN: "shipsprint.site",
  },
  serverEnv: () => ({
    DODO_PAYMENTS_WEBHOOK_KEY: "whsec_test",
    NEXT_PUBLIC_ROOT_DOMAIN: "shipsprint.site",
  }),
  optionalEnv: () => ({
    NEXT_PUBLIC_ROOT_DOMAIN: "shipsprint.site",
    CRON_SECRET: undefined,
  }),
  invalidateEnvCache: vi.fn(),
}));

import { isValidUuid } from "@/lib/validation";
import { extractPlanFromRelation, FREE_PLAN as PLANS_FREE_PLAN } from "@/lib/plans";
import { FREE_PLAN as LOOKUP_FREE_PLAN } from "@/lib/site-lookup";
import { classifyHost, stripCustomerSitePrefix } from "@/lib/host";
import {
  GET as siteGET,
  PUT as sitePUT,
  DELETE as siteDELETE,
} from "@/app/api/sites/[id]/route";
import {
  GET as aiDiscoveryGET,
  PUT as aiDiscoveryPUT,
} from "@/app/api/sites/[id]/ai-discovery/route";
import { POST as aiScanPOST } from "@/app/api/sites/[id]/ai-discovery/scan/route";
import {
  GET as subscribersGET,
  DELETE as subscribersDELETE,
} from "@/app/api/sites/[id]/subscribers/route";
import { GET as domainsGET } from "@/app/api/domains/route";
import { POST as simulateUpgradePOST } from "@/app/api/dev/simulate-upgrade/route";
import { POST as webhookPOST } from "@/app/api/billing/webhook/route";

const VALID_UUID = "11111111-1111-4111-8111-111111111111";

function collectSourceFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectSourceFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

describe("LOW — UUID validation & error sanitization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({ data: { user: { id: "user_1" } } });
  });

  it("isValidUuid accepts RFC 4122 UUIDs and rejects malformed strings", () => {
    expect(isValidUuid(VALID_UUID)).toBe(true);
    expect(isValidUuid("not-a-uuid")).toBe(false);
    expect(isValidUuid("11111111-1111-4111-8111-11111111111")).toBe(false);
    expect(isValidUuid("")).toBe(false);
    expect(isValidUuid(null)).toBe(false);
    expect(isValidUuid(123)).toBe(false);
  });

  it("returns 400 upfront for malformed UUIDs across site/domain routes without querying Supabase", async () => {
    const badId = "bad-id";
    const siteParams = { params: Promise.resolve({ id: badId }) };

    const resSiteGet = await siteGET(
      new NextRequest(`http://localhost:3000/api/sites/${badId}`),
      siteParams
    );
    expect(resSiteGet.status).toBe(400);

    const resSitePut = await sitePUT(
      new NextRequest(`http://localhost:3000/api/sites/${badId}`, {
        method: "PUT",
        body: JSON.stringify({}),
      }),
      siteParams
    );
    expect(resSitePut.status).toBe(400);

    const resSiteDel = await siteDELETE(
      new NextRequest(`http://localhost:3000/api/sites/${badId}`, {
        method: "DELETE",
      }),
      siteParams
    );
    expect(resSiteDel.status).toBe(400);

    const resAiGet = await aiDiscoveryGET(
      new NextRequest(`http://localhost:3000/api/sites/${badId}/ai-discovery`),
      siteParams
    );
    expect(resAiGet.status).toBe(400);

    const resAiPut = await aiDiscoveryPUT(
      new NextRequest(`http://localhost:3000/api/sites/${badId}/ai-discovery`, {
        method: "PUT",
        body: JSON.stringify({}),
      }),
      siteParams
    );
    expect(resAiPut.status).toBe(400);

    const resAiScan = await aiScanPOST(
      new NextRequest(
        `http://localhost:3000/api/sites/${badId}/ai-discovery/scan`,
        { method: "POST" }
      ),
      siteParams
    );
    expect(resAiScan.status).toBe(400);

    const resSubGet = await subscribersGET(
      new NextRequest(`http://localhost:3000/api/sites/${badId}/subscribers`),
      siteParams
    );
    expect(resSubGet.status).toBe(400);

    const resSubDelBadSite = await subscribersDELETE(
      new NextRequest(
        `http://localhost:3000/api/sites/${badId}/subscribers?subscriber_id=${VALID_UUID}`,
        { method: "DELETE" }
      ),
      siteParams
    );
    expect(resSubDelBadSite.status).toBe(400);

    const resSubDelBadSub = await subscribersDELETE(
      new NextRequest(
        `http://localhost:3000/api/sites/${VALID_UUID}/subscribers?subscriber_id=bad-sub`,
        { method: "DELETE" }
      ),
      { params: Promise.resolve({ id: VALID_UUID }) }
    );
    expect(resSubDelBadSub.status).toBe(400);

    const resDomain = await domainsGET(
      new NextRequest(`http://localhost:3000/api/domains?site_id=${badId}`)
    );
    expect(resDomain.status).toBe(400);

    expect(mockFrom).not.toHaveBeenCalled();
    expect(mockAdminFrom).not.toHaveBeenCalled();
  });

  it("does not leak raw database error.message in 500 responses from PUT/DELETE /api/sites/[id]", async () => {
    const dbSecretMessage =
      'relation "sites" violates foreign key constraint "secret_idx_42"';

    mockFrom.mockImplementation(() => ({
      select: () => ({
        eq: () => ({
          eq: () => ({
            single: async () => ({
              data: { id: VALID_UUID, user_id: "user_1", content: {} },
              error: null,
            }),
          }),
        }),
      }),
      update: () => ({
        eq: () => ({
          select: () => ({
            single: async () => ({
              data: null,
              error: { message: dbSecretMessage },
            }),
          }),
        }),
      }),
      delete: () => ({
        eq: () => ({
          eq: async () => ({ error: { message: dbSecretMessage } }),
        }),
      }),
    }));

    const putRes = await sitePUT(
      new NextRequest(`http://localhost:3000/api/sites/${VALID_UUID}`, {
        method: "PUT",
        body: JSON.stringify({ status: "draft" }),
      }),
      { params: Promise.resolve({ id: VALID_UUID }) }
    );
    expect(putRes.status).toBe(500);
    const putBody = (await putRes.json()) as { error: string };
    expect(putBody.error).not.toContain("secret_idx_42");

    const delRes = await siteDELETE(
      new NextRequest(`http://localhost:3000/api/sites/${VALID_UUID}`, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: VALID_UUID }) }
    );
    expect(delRes.status).toBe(500);
    const delBody = (await delRes.json()) as { error: string };
    expect(delBody.error).not.toContain("secret_idx_42");
  });
});

describe("LOW — dev/simulate-upgrade & webhook .or() interpolation guards", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({ data: { user: { id: "user_1" } } });
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("blocks /api/dev/simulate-upgrade in production, without opt-in flag, or in live_mode", async () => {
    const makeReq = () =>
      new NextRequest("http://localhost:3000/api/dev/simulate-upgrade", {
        method: "POST",
        body: JSON.stringify({ plan_id: "pro" }),
      });

    // Missing ALLOW_DEV_SIMULATE_UPGRADE
    delete process.env.ALLOW_DEV_SIMULATE_UPGRADE;
    (process.env as Record<string, string>).NODE_ENV = "development";
    expect((await simulateUpgradePOST(makeReq())).status).toBe(404);

    // Production even with opt-in flag
    process.env.ALLOW_DEV_SIMULATE_UPGRADE = "true";
    (process.env as Record<string, string>).NODE_ENV = "production";
    expect((await simulateUpgradePOST(makeReq())).status).toBe(404);

    // live_mode even in development with opt-in flag
    (process.env as Record<string, string>).NODE_ENV = "development";
    process.env.DODO_PAYMENTS_ENVIRONMENT = "live_mode";
    expect((await simulateUpgradePOST(makeReq())).status).toBe(404);
  });

  it("permits /api/dev/simulate-upgrade in non-live dev with explicit opt-in and surfaces DB failures cleanly", async () => {
    (process.env as Record<string, string>).NODE_ENV = "development";
    process.env.ALLOW_DEV_SIMULATE_UPGRADE = "true";
    process.env.DODO_PAYMENTS_ENVIRONMENT = "test_mode";

    mockAdminFrom.mockReturnValueOnce({
      update: () => ({
        eq: async () => ({ error: null }),
      }),
    });

    const okRes = await simulateUpgradePOST(
      new NextRequest("http://localhost:3000/api/dev/simulate-upgrade", {
        method: "POST",
        body: JSON.stringify({ plan_id: "pro" }),
      })
    );
    expect(okRes.status).toBe(200);
    expect(await okRes.json()).toEqual({
      ok: true,
      simulated: true,
      plan_id: "pro",
    });

    mockAdminFrom.mockReturnValueOnce({
      update: () => ({
        eq: async () => ({ error: { message: "db error" } }),
      }),
    });
    const errRes = await simulateUpgradePOST(
      new NextRequest("http://localhost:3000/api/dev/simulate-upgrade", {
        method: "POST",
        body: JSON.stringify({ plan_id: "basic" }),
      })
    );
    expect(errRes.status).toBe(500);
  });

  it("rejects unsafe subscription_id characters before building PostgREST .or() filters", async () => {
    const orSpy = vi.fn();
    const upsertSpy = vi.fn(async () => ({ error: null }));
    const markNotes: Array<{ processed?: boolean; note?: string }> = [];

    mockUnwrap.mockReturnValue({
      type: "subscription.active",
      timestamp: new Date().toISOString(),
      data: {
        subscription_id: "sub_123,user_id.neq.null",
        product_id: "pdt_pro",
        status: "active",
        metadata: { user_id: "user_1" },
      },
    });

    mockAdminFrom.mockImplementation((table: string) => {
      if (table === "webhook_events") {
        return {
          insert: () => ({
            select: () => ({
              single: async () => ({ data: { id: 1 }, error: null }),
            }),
          }),
          update: (values: { processed?: boolean; note?: string }) => {
            markNotes.push(values);
            return { eq: async () => ({ error: null }) };
          },
        };
      }
      if (table === "checkout_intents") {
        return {
          select: () => ({
            eq: () => ({
              not: () => ({
                limit: () => ({
                  maybeSingle: async () => ({
                    data: { user_id: "user_1" },
                    error: null,
                  }),
                }),
              }),
            }),
          }),
          update: () => ({
            eq: () => ({
              eq: () => ({
                or: orSpy,
              }),
            }),
          }),
        };
      }
      if (table === "subscriptions") {
        return {
          select: () => ({
            eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }),
          }),
          upsert: upsertSpy,
        };
      }
      if (table === "plan_products") {
        return {
          select: () => ({
            order: async () => ({
              data: [
                {
                  id: "pro_monthly",
                  plan_id: "pro",
                  billing_period: "monthly",
                  price_cents: 999,
                  dodo_product_id: "pdt_pro",
                  is_active: true,
                },
              ],
              error: null,
            }),
          }),
        };
      }
      if (table === "profiles") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: { dodo_customer_id: "cus_1" },
                error: null,
              }),
            }),
          }),
          update: () => ({
            eq: async () => ({ error: null }),
          }),
        };
      }
      return {};
    });

    const req = new NextRequest("http://localhost:3000/api/billing/webhook", {
      method: "POST",
      headers: { "webhook-id": "evt_bad_sub_1" },
      body: "{}",
    });
    const res = await webhookPOST(req);
    expect(res.status).toBe(500);
    expect(upsertSpy).not.toHaveBeenCalled();
    expect(orSpy).not.toHaveBeenCalled();
    expect(markNotes).toContainEqual({
      processed: false,
      note: "processing error",
    });
  });
});

describe("LOW — architecture, shared plan helpers, renderer & editor consistency", () => {
  const rootDir = path.resolve(__dirname, "..");

  it("extracts host routing into lib/host.ts with zero @/proxy imports inside app/ or lib/", () => {
    expect(classifyHost("localhost:3000")).toEqual({
      kind: "app",
      value: null,
    });
    expect(classifyHost("focusflow.localhost")).toEqual({
      kind: "subdomain",
      value: "focusflow",
    });
    expect(classifyHost("mybrand.com")).toEqual({
      kind: "custom",
      value: "mybrand.com",
    });
    expect(stripCustomerSitePrefix("/site/focusflow/pricing", "focusflow")).toBe(
      "/pricing"
    );

    const sourceFiles = [
      ...collectSourceFiles(path.join(rootDir, "app")),
      ...collectSourceFiles(path.join(rootDir, "lib")),
    ];
    for (const file of sourceFiles) {
      const content = fs.readFileSync(file, "utf8");
      expect(
        content,
        `Unexpected @/proxy import in ${path.relative(rootDir, file)}`
      ).not.toMatch(/from\s+["']@\/proxy["']/);
    }
  });

  it("shares the authoritative FREE_PLAN and normalizes embedded plan relations", () => {
    expect(LOOKUP_FREE_PLAN).toBe(PLANS_FREE_PLAN);
    expect(PLANS_FREE_PLAN.has_ai_discovery).toBe(false);

    expect(extractPlanFromRelation(null)).toBeNull();
    expect(extractPlanFromRelation(undefined)).toBeNull();
    expect(extractPlanFromRelation([])).toBeNull();
    expect(extractPlanFromRelation(PLANS_FREE_PLAN)).toBe(PLANS_FREE_PLAN);
    expect(extractPlanFromRelation([PLANS_FREE_PLAN])).toBe(PLANS_FREE_PLAN);
  });

  it("normalizes cover_image_url in renderers and drops SVG from editor upload accept attributes", () => {
    const pageRenderer = fs.readFileSync(
      path.join(rootDir, "components/renderer/page-renderer.tsx"),
      "utf8"
    );
    expect(pageRenderer).toContain("normalizeImageUrl(page.cover_image_url)");

    const siteRenderer = fs.readFileSync(
      path.join(rootDir, "components/renderer/site-renderer.tsx"),
      "utf8"
    );
    expect(siteRenderer).toContain("normalizeImageUrl(post.cover_image_url)");

    const componentFiles = collectSourceFiles(path.join(rootDir, "components"));
    for (const file of componentFiles) {
      const content = fs.readFileSync(file, "utf8");
      expect(
        content,
        `Unexpected image/svg+xml in ${path.relative(rootDir, file)}`
      ).not.toMatch(/accept=["'][^"']*image\/svg\+xml/);
    }
  });

  it("hardens SubscribersDialog clipboard handling, timers, and delete error reporting", () => {
    const dialog = fs.readFileSync(
      path.join(rootDir, "components/editor/subscribers-dialog.tsx"),
      "utf8"
    );
    expect(dialog).not.toContain("alert(");
    expect(dialog).toContain("onCountChangeRef.current?.(updated.length)");
    expect(dialog).toContain("clearTimeout");
    expect(dialog).toContain("navigator.clipboard?.writeText");
  });
});
