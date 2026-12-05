import type { PlanId, ProductId, SubscriptionStatus } from "@/types/database";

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

/**
 * Resolves a valid ISO timestamp from either the Dodo payload `timestamp` or
 * the Standard Webhooks `webhook-timestamp` (Unix seconds) header.
 */
export function parseWebhookEventTimestamp(
  payloadTimestamp?: string | null,
  headerTimestamp?: string | null
): string | null {
  if (payloadTimestamp) {
    const ms = Date.parse(payloadTimestamp);
    if (Number.isFinite(ms)) return new Date(ms).toISOString();
  }
  if (headerTimestamp) {
    const seconds = Number(headerTimestamp);
    if (Number.isFinite(seconds) && seconds > 0) {
      return new Date(seconds * 1000).toISOString();
    }
  }
  return null;
}

/**
 * Returns true if the incoming webhook timestamp is strictly older than the
 * latest event timestamp already applied to the subscription row.
 */
export function isStaleEvent(
  incomingTimestamp: string | null | undefined,
  lastEventAt: string | null | undefined
): boolean {
  if (!incomingTimestamp || !lastEventAt) return false;
  const incomingMs = Date.parse(incomingTimestamp);
  const lastMs = Date.parse(lastEventAt);
  if (!Number.isFinite(incomingMs) || !Number.isFinite(lastMs)) return false;
  return incomingMs < lastMs;
}

export interface RemoteSubscriptionSnapshot {
  status?: string | null;
  product_id?: string | null;
  next_billing_date?: string | null;
  cancel_at_next_billing_date?: boolean | null;
}

export interface LocalSubscriptionSnapshot {
  plan_id: PlanId;
  status: SubscriptionStatus;
  cancel_at_period_end?: boolean | null;
  current_period_end?: string | null;
}

export type RemoteReconcileAction =
  | { kind: "noop" }
  | { kind: "unresolved"; reason: string }
  | { kind: "downgrade"; targetStatus: "expired" | "failed"; reason: string }
  | {
      kind: "sync";
      planId: PlanId;
      status: SubscriptionStatus;
      cancelAtPeriodEnd: boolean;
      periodEnd: string | null;
      syncProfilePlan: boolean;
      reason: string;
    };

/**
 * Computes the corrective action during entitlement reconciliation, checking
 * both authoritative `remote.status` (catching dropped expiry/failure events)
 * and `remote.product_id`.
 */
export function classifyRemoteSubscription(
  remote: RemoteSubscriptionSnapshot,
  currentSub: LocalSubscriptionSnapshot,
  products: CatalogueProduct[],
  nowMs: number = Date.now()
): RemoteReconcileAction {
  const remoteStatus = remote.status ?? currentSub.status;

  if (remoteStatus === "expired" || remoteStatus === "failed") {
    return {
      kind: "downgrade",
      targetStatus: remoteStatus,
      reason: `remote subscription status is ${remoteStatus}`,
    };
  }

  if (remoteStatus === "cancelled") {
    const periodEndMs = remote.next_billing_date
      ? Date.parse(remote.next_billing_date)
      : NaN;
    if (!Number.isFinite(periodEndMs) || periodEndMs <= nowMs) {
      return {
        kind: "downgrade",
        targetStatus: "expired",
        reason: "remote subscription cancelled and period has ended",
      };
    }

    const periodEnd = new Date(periodEndMs).toISOString();
    const needsSync =
      currentSub.status !== "cancelled" ||
      !currentSub.cancel_at_period_end ||
      currentSub.current_period_end !== periodEnd;

    return needsSync
      ? {
          kind: "sync",
          planId: currentSub.plan_id,
          status: "cancelled",
          cancelAtPeriodEnd: true,
          periodEnd,
          syncProfilePlan: false,
          reason: "synced pending cancellation metadata",
        }
      : { kind: "noop" };
  }

  const planId = resolvePlanForEvent(
    {
      type: "subscription.plan_changed",
      productId: remote.product_id ?? null,
    },
    products
  );
  if (!planId) {
    return { kind: "unresolved", reason: "could not map remote product_id" };
  }

  const normalizedStatus = remoteStatus as SubscriptionStatus;
  const cancelAtPeriodEnd = Boolean(remote.cancel_at_next_billing_date);
  const periodEnd = resolvePeriodEnd(remote.next_billing_date);

  const planDrifted = planId !== currentSub.plan_id;
  const statusDrifted = normalizedStatus !== currentSub.status;
  const cancelFlagDrifted =
    cancelAtPeriodEnd !== Boolean(currentSub.cancel_at_period_end);

  if (planDrifted || statusDrifted || cancelFlagDrifted) {
    return {
      kind: "sync",
      planId,
      status: normalizedStatus,
      cancelAtPeriodEnd,
      periodEnd,
      syncProfilePlan:
        planDrifted &&
        (normalizedStatus === "active" || normalizedStatus === "trialing"),
      reason: "remote subscription state drifted",
    };
  }

  return { kind: "noop" };
}

function readString(
  source: Record<string, string | number | boolean> | undefined,
  key: string
): string | undefined {
  const value = source?.[key];
  return typeof value === "string" ? value : undefined;
}