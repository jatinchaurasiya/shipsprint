import type { PlanId, ProductId } from "@/types/database";

/**
 * Pure billing-webhook decision logic (H7).
 *
 * This module is the single source of truth for "what should happen to a
 * subscription when Dodo sends an event". The route handler in
 * `app/api/billing/webhook/route.ts` performs the I/O (signature verification,
 * DB writes, Dodo calls) and delegates every decision here, and the test suite
 * imports THESE functions rather than re-implementing them. That is the point:
 * the previous test file encoded its own copy of the rules, so the test could
 * pass while the handler drifted. With one implementation, it cannot.
 *
 * Nothing here touches the network or a database, so every branch is unit
 * tested exhaustively.
 */

export const ENTITLING_EVENTS = new Set([
  "subscription.active",
  "subscription.renewed",
  "subscription.updated",
  "subscription.unpaused",
  "subscription.plan_changed",
  "payment.succeeded",
]);

export const FAILURE_EVENTS = new Set([
  "payment.failed",
  "subscription.failed",
  "subscription.past_due",
  "subscription.on_hold",
  "dunning.started",
]);

/** Minimal product shape the resolver needs from the catalogue. */
export interface CatalogueProduct {
  id: ProductId;
  plan_id: PlanId;
  dodo_product_id: string | null;
}

/** The fields the handler reads off a Dodo event payload. */
export interface BillingEventFacts {
  type: string;
  subscriptionId?: string | null;
  productId?: string | null;
  metadata?: Record<string, string | number | boolean>;
}

/**
 * Resolves the target plan for an entitling event.
 *
 * `dodo_product_id` is authoritative; the `product_id`/`plan_id` metadata is a
 * fallback for the pre-migration case where the catalogue was not yet seeded.
 * Returns null when neither source maps to a known plan — the caller MUST treat
 * that as "retry" (5xx), never as a silent success, or the customer's plan
 * silently drifts (the H7 bug).
 */
export function resolvePlanForEvent(
  facts: BillingEventFacts,
  products: CatalogueProduct[]
): PlanId | null {
  const byDodoId = facts.productId
    ? products.find(
        (p) => p.dodo_product_id && p.dodo_product_id === facts.productId
      )
    : undefined;
  if (byDodoId) return byDodoId.plan_id;

  const metaProductId = readString(facts.metadata, "product_id");
  const byMeta = metaProductId
    ? products.find((p) => p.id === metaProductId)
    : undefined;
  if (byMeta) return byMeta.plan_id;

  const metaPlan = readString(facts.metadata, "plan_id");
  if (metaPlan === "free" || metaPlan === "basic" || metaPlan === "pro") {
    return metaPlan;
  }

  return null;
}

/** The product row (for `product_id`) matching an event, if any. */
export function resolveProductForEvent(
  facts: BillingEventFacts,
  products: CatalogueProduct[]
): CatalogueProduct | null {
  if (facts.productId) {
    const byDodoId = products.find(
      (p) => p.dodo_product_id && p.dodo_product_id === facts.productId
    );
    if (byDodoId) return byDodoId;
  }
  const metaProductId = readString(facts.metadata, "product_id");
  if (metaProductId) {
    const byMeta = products.find((p) => p.id === metaProductId);
    if (byMeta) return byMeta;
  }
  return null;
}

/**
 * How the handler should respond to an event it could NOT fully resolve.
 *
 * `retry` means "return 5xx so Dodo re-delivers" — used when an entitling or
 * plan-changing event references a product/user we cannot map, because a 200
 * here would make Dodo treat the delivery as done and the entitlement would
 * drift forever. `ok` means the event was handled (or is a non-entitling type
 * that needs no action).
 */
export type ResolutionOutcome =
  | { kind: "ok"; note: string }
  | { kind: "retry"; reason: "unresolved_user" | "unresolved_plan"; note: string };

export function classifyEntitlingResolution(
  facts: BillingEventFacts,
  products: CatalogueProduct[],
  userId: string | null
): ResolutionOutcome {
  if (!userId) {
    return {
      kind: "retry",
      reason: "unresolved_user",
      note: "could not resolve user",
    };
  }
  const plan = resolvePlanForEvent(facts, products);
  if (!plan) {
    return {
      kind: "retry",
      reason: "unresolved_plan",
      note: "could not map dodo product to a plan",
    };
  }
  return { kind: "ok", note: `granted ${plan}` };
}

/**
 * The renewal date to persist for an entitling event.
 *
 * `next_billing_date` is preferred, but some Dodo versions omit it on
 * `payment.succeeded`. Falling back to `previous_billing_date` + one period is
 * not safe to guess, so we return null and let the billing view render a
 * sensible "Renews automatically" fallback rather than a blank (H7 item 5).
 */
export function resolvePeriodEnd(
  nextBillingDate: string | null | undefined
): string | null {
  return nextBillingDate ?? null;
}

function readString(
  source: Record<string, string | number | boolean> | undefined,
  key: string
): string | undefined {
  const value = source?.[key];
  return typeof value === "string" ? value : undefined;
}