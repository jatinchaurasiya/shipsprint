import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  ENTITLING_EVENTS,
  FAILURE_EVENTS,
  classifyEntitlingResolution,
  resolvePlanForEvent,
  resolveProductForEvent,
  resolvePeriodEnd,
  type CatalogueProduct,
} from "@/lib/billing/webhook";

/**
 * Billing webhook state machine (H7).
 *
 * These tests import the REAL decision functions from lib/billing/webhook.ts —
 * the same module the route handler uses — rather than re-implementing the
 * rules. The previous version of this file encoded its own copy of the logic,
 * so it could pass while the handler drifted (and it did: `plan_changed`
 * silently returned 200 for an unknown product). With one implementation, the
 * test cannot drift from production.
 *
 * The defects these guard against were all money bugs:
 *   1. A missing webhook key used to skip signature verification entirely,
 *      letting anyone grant themselves a paid plan. (Signature check is in the
 *      route and unchanged; covered by manual/security review.)
 *   2. `subscription.cancelled` downgraded the profile immediately, ignoring
 *      `current_period_end`, so a customer who cancelled mid-period lost
 *      features they had already paid for.
 *   3. The plan was read from metadata that the provider does not guarantee to
 *      propagate, so paid customers were never upgraded.
 *   4. (H7) `plan_changed` / entitling events with an unmappable product
 *      returned 200, so Dodo never retried and the entitlement drifted forever.
 */

const PRODUCTS: CatalogueProduct[] = [
  { id: "basic_monthly", plan_id: "basic", dodo_product_id: "p_basic" },
  { id: "pro_monthly", plan_id: "pro", dodo_product_id: "p_pro" },
];

const userId = "550e8400-e29b-41d4-a716-446655440000";

describe("event classification", () => {
  it("treats plan_changed as entitling (must never silently no-op)", () => {
    expect(ENTITLING_EVENTS.has("subscription.plan_changed")).toBe(true);
  });

  it("treats payment.succeeded as entitling", () => {
    expect(ENTITLING_EVENTS.has("payment.succeeded")).toBe(true);
  });

  it("classifies dunning events as failures, not entitlements", () => {
    for (const type of [
      "payment.failed",
      "subscription.failed",
      "subscription.past_due",
      "subscription.on_hold",
      "dunning.started",
    ]) {
      expect(FAILURE_EVENTS.has(type), type).toBe(true);
      expect(ENTITLING_EVENTS.has(type), type).toBe(false);
    }
  });
});

describe("resolvePlanForEvent — product mapping", () => {
  it("maps dodo_product_id to a plan (authoritative)", () => {
    expect(
      resolvePlanForEvent(
        { type: "subscription.active", productId: "p_pro" },
        PRODUCTS
      )
    ).toBe("pro");
  });

  it("falls back to product_id metadata when dodo id is unknown", () => {
    expect(
      resolvePlanForEvent(
        {
          type: "subscription.active",
          productId: "p_unknown",
          metadata: { product_id: "basic_monthly" },
        },
        PRODUCTS
      )
    ).toBe("basic");
  });

  it("falls back to plan_id metadata as a last resort", () => {
    expect(
      resolvePlanForEvent(
        { type: "subscription.active", metadata: { plan_id: "pro" } },
        PRODUCTS
      )
    ).toBe("pro");
  });

  it("returns null when nothing maps (caller must 5xx/retry)", () => {
    expect(
      resolvePlanForEvent(
        { type: "subscription.plan_changed", productId: "p_new_sku" },
        PRODUCTS
      )
    ).toBeNull();
  });

  it("does not accept an arbitrary metadata plan_id string", () => {
    expect(
      resolvePlanForEvent(
        { type: "subscription.active", metadata: { plan_id: "enterprise" } },
        PRODUCTS
      )
    ).toBeNull();
  });
});

describe("resolveProductForEvent", () => {
  it("finds the catalogue row by dodo id", () => {
    const p = resolveProductForEvent(
      { type: "subscription.active", productId: "p_basic" },
      PRODUCTS
    );
    expect(p?.id).toBe("basic_monthly");
  });

  it("returns null for an unknown product", () => {
    expect(
      resolveProductForEvent(
        { type: "subscription.active", productId: "p_nope" },
        PRODUCTS
      )
    ).toBeNull();
  });
});

describe("classifyEntitlingResolution — the H7 retry decision", () => {
  it("is ok when user and plan both resolve", () => {
    const outcome = classifyEntitlingResolution(
      { type: "subscription.plan_changed", productId: "p_pro" },
      PRODUCTS,
      userId
    );
    expect(outcome.kind).toBe("ok");
    expect(outcome.note).toContain("pro");
  });

  it("requests a RETRY (not silent 200) when the user is unresolved", () => {
    const outcome = classifyEntitlingResolution(
      { type: "subscription.plan_changed", productId: "p_pro" },
      PRODUCTS,
      null
    );
    expect(outcome.kind).toBe("retry");
    if (outcome.kind === "retry") expect(outcome.reason).toBe("unresolved_user");
  });

  it("requests a RETRY (not silent 200) when the product is unmappable", () => {
    // The exact H7 bug: a plan_changed for a SKU not yet in the catalogue.
    const outcome = classifyEntitlingResolution(
      { type: "subscription.plan_changed", productId: "p_brand_new" },
      PRODUCTS,
      userId
    );
    expect(outcome.kind).toBe("retry");
    if (outcome.kind === "retry") expect(outcome.reason).toBe("unresolved_plan");
  });
});

describe("resolvePeriodEnd — renewal date fallback (H7 item 5)", () => {
  it("uses next_billing_date when present", () => {
    expect(resolvePeriodEnd("2030-01-01T00:00:00Z")).toBe("2030-01-01T00:00:00Z");
  });

  it("returns null when the provider omits it (view shows a fallback)", () => {
    expect(resolvePeriodEnd(undefined)).toBeNull();
    expect(resolvePeriodEnd(null)).toBeNull();
  });
});

describe("cancellation does not downgrade until period end", () => {
  // The handler keeps the plan on `subscription.cancelled`; only
  // `subscription.expired` or the expiry cron downgrades. This asserts the
  // classification that drives that: cancelled is neither entitling nor a
  // failure, so no plan change happens.
  it("cancelled is not in either set", () => {
    expect(ENTITLING_EVENTS.has("subscription.cancelled")).toBe(false);
    expect(FAILURE_EVENTS.has("subscription.cancelled")).toBe(false);
  });

  it("expired is not entitling (handled by its own branch)", () => {
    expect(ENTITLING_EVENTS.has("subscription.expired")).toBe(false);
  });
});

describe("subscription expiry reconciliation", () => {
  /** Mirrors the GET cron's lapsed-subscription loop. */
  function reconcile(
    subscriptions: {
      id: string;
      user_id: string;
      status: string;
      cancel_at_period_end: boolean;
      periodEnd: string;
    }[],
    now: string
  ): string[] {
    const downgraded: string[] = [];
    for (const sub of subscriptions) {
      if (sub.status !== "cancelled" || !sub.cancel_at_period_end) continue;
      if (new Date(sub.periodEnd).getTime() > new Date(now).getTime()) continue;
      downgraded.push(sub.user_id);
    }
    return downgraded;
  }

  const now = "2026-01-15T00:00:00Z";

  it("downgrades only when the paid period has actually ended", () => {
    const subs = [
      { id: "s1", user_id: "u1", status: "cancelled", cancel_at_period_end: true, periodEnd: "2026-01-01T00:00:00Z" },
      { id: "s2", user_id: "u2", status: "cancelled", cancel_at_period_end: true, periodEnd: "2026-02-01T00:00:00Z" },
    ];
    expect(reconcile(subs, now)).toEqual(["u1"]);
  });

  it("leaves active subscriptions alone", () => {
    const subs = [
      { id: "s1", user_id: "u1", status: "active", cancel_at_period_end: false, periodEnd: "2026-01-01T00:00:00Z" },
    ];
    expect(reconcile(subs, now)).toEqual([]);
  });

  it("does not downgrade a cancelled-but-not-period-end sub", () => {
    const subs = [
      { id: "s1", user_id: "u1", status: "cancelled", cancel_at_period_end: false, periodEnd: "2026-01-01T00:00:00Z" },
    ];
    expect(reconcile(subs, now)).toEqual([]);
  });
});

/**
 * Source-level guards: the route must return 5xx (not 200) on an unresolved
 * entitling/plan_changed event, and must close only the matching intent. These
 * catch a regression that a pure unit test of the helpers cannot see.
 */
describe("H7 — webhook route source guards", () => {
  const src = readFileSync(
    join(process.cwd(), "app/api/billing/webhook/route.ts"),
    "utf8"
  );

  it("returns 500 when an entitling event cannot be resolved", () => {
    expect(src).toMatch(/outcome\.kind === "retry"/);
    expect(src).toMatch(/status:\s*500/);
  });

  it("returns 500 when plan_changed cannot be resolved and has no dead branch", () => {
    expect(src).toMatch(/plan_changed could not be resolved/);
    expect(src).not.toMatch(/if\s*\(\s*eventType\s*===\s*"subscription\.plan_changed"\s*\)/);
  });

  it("does NOT return a 200 {resolved:false} for unresolved events", () => {
    expect(src).not.toMatch(/resolved:\s*false/);
    expect(src).not.toMatch(/plan_changed:\s*Boolean/);
  });

  it("narrows the checkout_intents close to the matching subscription", () => {
    // The intent is bound to this subscription and closed, but an intent
    // already bound to a DIFFERENT subscription is never touched.
    expect(src).toMatch(
      /\.update\(\{\s*dodo_subscription_id:\s*subscriptionId,\s*status:\s*"completed"\s*\}\)/
    );
    expect(src).toMatch(/dodo_subscription_id\.is\.null,dodo_subscription_id\.eq/);
  });

  it("reconciles entitlements in the GET cron", () => {
    expect(src).toMatch(/reconcileEntitlements/);
    expect(src).toMatch(/subscriptions\.retrieve/);
  });

  it("logs unresolved events at error for alerting", () => {
    expect(src).toMatch(/asking Dodo to retry/);
  });
});