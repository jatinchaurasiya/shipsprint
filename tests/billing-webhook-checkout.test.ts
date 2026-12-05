import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const {
  mockCreateClient,
  mockAdminFrom,
  mockCustomersCreate,
  mockCheckoutSessionsCreate,
  mockWebhookUnwrap,
  mockSubRetrieve,
} = vi.hoisted(() => ({
  mockCreateClient: vi.fn(),
  mockAdminFrom: vi.fn(),
  mockCustomersCreate: vi.fn(),
  mockCheckoutSessionsCreate: vi.fn(),
  mockWebhookUnwrap: vi.fn(),
  mockSubRetrieve: vi.fn(),
}));

vi.mock("server-only", () => ({}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: mockCreateClient,
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({ from: mockAdminFrom }),
}));

vi.mock("dodopayments", () => ({
  default: class MockDodoPayments {
    customers = {
      create: mockCustomersCreate,
      customerPortal: { create: vi.fn() },
    };
    checkoutSessions = { create: mockCheckoutSessionsCreate };
    webhooks = { unwrap: mockWebhookUnwrap };
    subscriptions = { retrieve: mockSubRetrieve };
  },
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

import {
  classifyRemoteSubscription,
  isStaleEvent,
  parseWebhookEventTimestamp,
  type CatalogueProduct,
} from "@/lib/billing/webhook";
import { POST as webhookPOST } from "@/app/api/billing/webhook/route";
import { POST as checkoutPOST } from "@/app/api/billing/checkout/route";

const CATALOGUE: CatalogueProduct[] = [
  { id: "basic_monthly", plan_id: "basic", dodo_product_id: "pdt_basic_m" },
  { id: "basic_yearly", plan_id: "basic", dodo_product_id: "pdt_basic_y" },
  { id: "pro_monthly", plan_id: "pro", dodo_product_id: "pdt_pro_m" },
  { id: "pro_yearly", plan_id: "pro", dodo_product_id: "pdt_pro_y" },
];

describe("HIGH-4 — Webhook timestamp ordering & remote reconciliation helpers", () => {
  it("parses ISO payload timestamps or Unix header timestamps", () => {
    expect(parseWebhookEventTimestamp("2026-12-05T10:00:00Z", null)).toBe(
      "2026-12-05T10:00:00.000Z"
    );
    expect(parseWebhookEventTimestamp(undefined, "1700000000")).toBe(
      new Date(1700000000 * 1000).toISOString()
    );
  });

  it("identifies strictly older events as stale", () => {
    expect(isStaleEvent("2026-12-05T09:59:00Z", "2026-12-05T10:00:00Z")).toBe(true);
    expect(isStaleEvent("2026-12-05T10:00:00Z", "2026-12-05T10:00:00Z")).toBe(false);
    expect(isStaleEvent("2026-12-05T10:05:00Z", "2026-12-05T10:00:00Z")).toBe(false);
  });

  it("reconcile classifier downgrades dropped expired/failed subscriptions", () => {
    expect(
      classifyRemoteSubscription(
        { status: "expired", product_id: "pdt_pro_m" },
        { plan_id: "pro", status: "active" },
        CATALOGUE
      )
    ).toMatchObject({ kind: "downgrade", targetStatus: "expired" });

    expect(
      classifyRemoteSubscription(
        { status: "failed", product_id: "pdt_basic_m" },
        { plan_id: "basic", status: "past_due" },
        CATALOGUE
      )
    ).toMatchObject({ kind: "downgrade", targetStatus: "failed" });
  });

  it("reconcile classifier preserves paid tier for future-end cancellation and syncs drift", () => {
    const nowMs = Date.parse("2026-12-05T12:00:00Z");
    const action = classifyRemoteSubscription(
      {
        status: "cancelled",
        product_id: "pdt_pro_m",
        next_billing_date: "2026-12-20T00:00:00Z",
        cancel_at_next_billing_date: true,
      },
      { plan_id: "pro", status: "active" },
      CATALOGUE,
      nowMs
    );
    expect(action).toMatchObject({
      kind: "sync",
      status: "cancelled",
      syncProfilePlan: false,
    });
  });
});

describe("HIGH-4 — POST /api/billing/webhook idempotency, monotonic guard, and DB error checks", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon_key";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service_role_key";
    process.env.DODO_PAYMENTS_API_KEY = "dodo_api";
    process.env.DODO_PAYMENTS_WEBHOOK_KEY = "dodo_wh";
    process.env.DODO_PAYMENTS_ENVIRONMENT = "test_mode";
    process.env.R2_ACCOUNT_ID = "acc";
    process.env.R2_ACCESS_KEY_ID = "key";
    process.env.R2_SECRET_ACCESS_KEY = "sec";
    process.env.R2_BUCKET_NAME = "bucket";
    process.env.CRON_SECRET = "cron";
  });

  it("short-circuits duplicate webhook-id deliveries when already processed", async () => {
    mockWebhookUnwrap.mockReturnValue({
      type: "subscription.active",
      timestamp: "2026-12-05T12:00:00Z",
      data: { subscription_id: "sub_1", product_id: "pdt_pro_m" },
    });

    const profileUpdateSpy = vi.fn();
    mockAdminFrom.mockImplementation((table: string) => {
      if (table === "webhook_events") {
        return {
          insert: () => ({
            select: () => ({
              single: async () => ({
                data: null,
                error: { code: "23505", message: "duplicate key" },
              }),
            }),
          }),
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: { id: 42, processed: true },
                error: null,
              }),
            }),
          }),
        };
      }
      if (table === "profiles") {
        return { update: profileUpdateSpy };
      }
      return {};
    });

    const req = new NextRequest("http://localhost:3000/api/billing/webhook", {
      method: "POST",
      headers: { "webhook-id": "msg_already_done" },
      body: "{}",
    });
    const res = await webhookPOST(req);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.duplicate).toBe(true);
    expect(profileUpdateSpy).not.toHaveBeenCalled();
  });

  it("ignores stale out-of-order events older than subscriptions.last_event_at", async () => {
    mockWebhookUnwrap.mockReturnValue({
      type: "subscription.active",
      timestamp: "2026-12-05T09:00:00Z",
      data: {
        subscription_id: "sub_ordered",
        product_id: "pdt_basic_m",
      },
    });

    const profileUpdateSpy = vi.fn();
    mockAdminFrom.mockImplementation((table: string) => {
      if (table === "webhook_events") {
        return {
          insert: () => ({
            select: () => ({
              single: async () => ({ data: { id: 99 }, error: null }),
            }),
          }),
          update: () => ({ eq: async () => ({ error: null }) }),
        };
      }
      if (table === "subscriptions") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: { last_event_at: "2026-12-05T12:00:00Z" },
                error: null,
              }),
            }),
          }),
        };
      }
      if (table === "profiles") {
        return { update: profileUpdateSpy };
      }
      return {};
    });

    const req = new NextRequest("http://localhost:3000/api/billing/webhook", {
      method: "POST",
      headers: { "webhook-id": "msg_late" },
      body: "{}",
    });
    const res = await webhookPOST(req);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.stale).toBe(true);
    expect(profileUpdateSpy).not.toHaveBeenCalled();
  });

  it("returns 500 when profiles.update fails so Dodo retries", async () => {
    mockWebhookUnwrap.mockReturnValue({
      type: "subscription.active",
      timestamp: "2026-12-05T12:00:00Z",
      data: {
        subscription_id: "sub_new",
        product_id: "pdt_pro_m",
        metadata: { user_id: "user_1" },
        customer: { customer_id: "cus_1" },
      },
    });

    mockAdminFrom.mockImplementation((table: string) => {
      if (table === "webhook_events") {
        return {
          insert: () => ({
            select: () => ({
              single: async () => ({ data: { id: 101 }, error: null }),
            }),
          }),
          update: () => ({ eq: async () => ({ error: null }) }),
        };
      }
      if (table === "subscriptions") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: null, error: null }),
            }),
          }),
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
        };
      }
      if (table === "products") {
        return {
          select: () => ({
            eq: async () => ({ data: CATALOGUE, error: null }),
          }),
        };
      }
      if (table === "profiles") {
        return {
          update: () => ({
            eq: async () => ({
              error: { message: "connection terminated unexpectedly" },
            }),
          }),
        };
      }
      return {};
    });

    const req = new NextRequest("http://localhost:3000/api/billing/webhook", {
      method: "POST",
      headers: { "webhook-id": "msg_db_fail" },
      body: "{}",
    });
    const res = await webhookPOST(req);
    expect(res.status).toBe(500);
  });
});

describe("HIGH-4 — POST /api/billing/checkout customer reuse & period switches", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_APP_URL = "https://shipsprint.site";
    process.env.NEXT_PUBLIC_ROOT_DOMAIN = "shipsprint.site";
    mockCheckoutSessionsCreate.mockResolvedValue({
      session_id: "cs_123",
      checkout_url: "https://checkout.dodopayments.com/session/cs_123",
    });
  });

  it("allows monthly <-> yearly switch on same tier and reuses existing dodo_customer_id", async () => {
    mockCreateClient.mockResolvedValue({
      auth: {
        getUser: async () => ({
          data: {
            user: {
              id: "user_basic",
              email: "basic@example.com",
              user_metadata: { name: "Basic User" },
            },
          },
        }),
      },
      from: () => ({
        select: () => ({
          eq: () => ({
            single: async () => ({
              data: { plan_id: "basic", dodo_customer_id: "cus_existing_99" },
              error: null,
            }),
          }),
        }),
      }),
    });

    const profileUpdateSpy = vi.fn();
    mockAdminFrom.mockImplementation((table: string) => {
      if (table === "products") {
        return {
          select: () => ({
            eq: async () => ({
              data: [
                {
                  id: "basic_yearly",
                  plan_id: "basic",
                  billing_period: "yearly",
                  name: "Basic - yearly",
                  price_cents: 3599,
                  dodo_product_id: "pdt_basic_y",
                  is_active: true,
                  sort_order: 11,
                },
              ],
              error: null,
            }),
          }),
        };
      }
      if (table === "subscriptions") {
        return {
          select: () => ({
            eq: () => ({
              in: () => ({
                limit: () => ({
                  maybeSingle: async () => ({
                    data: { product_id: "basic_monthly" },
                    error: null,
                  }),
                }),
              }),
            }),
          }),
        };
      }
      if (table === "checkout_intents") {
        return {
          insert: async () => ({ error: null }),
        };
      }
      if (table === "profiles") {
        return { update: profileUpdateSpy };
      }
      return {};
    });

    const req = new NextRequest("http://localhost:3000/api/billing/checkout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ product_id: "basic_yearly" }),
    });
    const res = await checkoutPOST(req);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.url).toContain("checkout.dodopayments.com");
    // Existing customer reused -> never created again and never overwritten on profile!
    expect(mockCustomersCreate).not.toHaveBeenCalled();
    expect(profileUpdateSpy).not.toHaveBeenCalled();
    expect(mockCheckoutSessionsCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        customer: { customer_id: "cus_existing_99" },
      })
    );
  });

  it("blocks strictly lower-rank tier downgrade via checkout with 409", async () => {
    mockCreateClient.mockResolvedValue({
      auth: {
        getUser: async () => ({
          data: { user: { id: "user_pro", email: "pro@example.com" } },
        }),
      },
      from: () => ({
        select: () => ({
          eq: () => ({
            single: async () => ({
              data: { plan_id: "pro", dodo_customer_id: "cus_pro" },
              error: null,
            }),
          }),
        }),
      }),
    });

    mockAdminFrom.mockImplementation((table: string) => {
      if (table === "products") {
        return {
          select: () => ({
            eq: async () => ({
              data: [
                {
                  id: "basic_monthly",
                  plan_id: "basic",
                  billing_period: "monthly",
                  name: "Basic - monthly",
                  price_cents: 399,
                  dodo_product_id: "pdt_basic_m",
                  is_active: true,
                  sort_order: 10,
                },
              ],
              error: null,
            }),
          }),
        };
      }
      return {};
    });

    const req = new NextRequest("http://localhost:3000/api/billing/checkout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ product_id: "basic_monthly" }),
    });
    const res = await checkoutPOST(req);
    expect(res.status).toBe(409);
  });
});
