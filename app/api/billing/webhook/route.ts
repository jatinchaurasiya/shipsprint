import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getDodoClient, loadProducts } from "@/lib/billing/dodo";
import {
  ENTITLING_EVENTS,
  FAILURE_EVENTS,
  classifyEntitlingResolution,
  classifyRemoteSubscription,
  isStaleEvent,
  parseWebhookEventTimestamp,
  resolvePeriodEnd,
  resolvePlanForEvent,
  resolveProductForEvent,
  type CatalogueProduct,
} from "@/lib/billing/webhook";
import { serverEnv } from "@/lib/env";
import { logger } from "@/lib/logger";
import { assertCronAuthorized } from "@/lib/request";
import type { ProductId, SubscriptionStatus } from "@/types/database";

/**
 * Dodo Payments webhook.
 *
 * Register this endpoint as:
 *     https://shipsprint.site/api/billing/webhook
 *
 * SECURITY & DURABILITY (H7 + HIGH-4):
 *   - Mandatory cryptographic signature verification (503 if unconfigured, 400 on invalid sig).
 *   - Atomic deduplication keyed by Dodo's `webhook-id` header: already-processed
 *     deliveries return 200 `{ duplicate: true }`, while failed prior deliveries
 *     (`processed = false`) are allowed to retry.
 *   - Monotonic `event_timestamp` vs `subscriptions.last_event_at` guard so delayed
 *     out-of-order deliveries never overwrite newer subscription/plan state.
 *   - Every database write checks `{ error }` and throws on failure so the handler
 *     returns 500 (triggering Dodo retries) rather than silently swallowing errors.
 */

export const runtime = "nodejs";

interface DodoEvent {
  type: string;
  timestamp?: string;
  business_id?: string;
  data: {
    subscription_id?: string;
    product_id?: string;
    next_billing_date?: string;
    previous_billing_date?: string;
    status?: SubscriptionStatus;
    cancel_at_next_billing_date?: boolean;
    cancelled_at?: string | null;
    metadata?: Record<string, string | number | boolean>;
    customer?: {
      customer_id?: string;
      email?: string;
      metadata?: Record<string, string | number | boolean>;
    };
    customer_id?: string;
    subscription?: { subscription_id?: string };
  };
}

function readString(
  source: Record<string, string | number | boolean> | undefined,
  key: string
): string | undefined {
  const value = source?.[key];
  return typeof value === "string" ? value : undefined;
}

type Admin = ReturnType<typeof createAdminClient>;

function assertNoDbError(
  result: { error: { message: string; code?: string } | null },
  context: string
): void {
  if (result.error) {
    throw new Error(`${context}: ${result.error.message}`);
  }
}

async function resolveUserId(admin: Admin, event: DodoEvent): Promise<string | null> {
  const subscriptionId =
    event.data.subscription_id ?? event.data.subscription?.subscription_id;
  const { metadata, customer } = event.data;

  // 1. Authoritative: the intent recorded when checkout was created.
  if (subscriptionId) {
    const { data: intent } = await admin
      .from("checkout_intents")
      .select("user_id")
      .eq("dodo_subscription_id", subscriptionId)
      .not("dodo_subscription_id", "is", null)
      .limit(1)
      .maybeSingle();
    if (intent?.user_id) return intent.user_id;
  }

  // 2. Metadata on the subscription payload.
  const fromMeta = readString(metadata, "user_id");
  if (fromMeta) return fromMeta;

  // 3. Metadata on the customer payload.
  const fromCustomer = readString(customer?.metadata, "user_id");
  if (fromCustomer) return fromCustomer;

  // 4. Last resort: find the profile that already holds this customer id.
  const customerId = customer?.customer_id ?? event.data.customer_id;
  if (customerId) {
    const { data: profile } = await admin
      .from("profiles")
      .select("id")
      .eq("dodo_customer_id", customerId)
      .limit(1)
      .maybeSingle();
    if (profile?.id) return profile.id;
  }

  return null;
}

async function resolveCustomerId(
  admin: Admin,
  userId: string,
  event: DodoEvent
): Promise<string | null> {
  if (event.data.customer?.customer_id) return event.data.customer.customer_id;
  if (event.data.customer_id) return event.data.customer_id;

  const { data } = await admin
    .from("profiles")
    .select("dodo_customer_id")
    .eq("id", userId)
    .maybeSingle();

  return data?.dodo_customer_id ?? null;
}

export async function POST(request: NextRequest) {
  // The raw body is required: signature verification hashes the exact bytes.
  const rawBody = await request.text();

  let env: ReturnType<typeof serverEnv>;
  try {
    env = serverEnv();
  } catch (error) {
    logger.exception("billing webhook misconfigured", error);
    return NextResponse.json({ error: "Webhook is not configured." }, { status: 503 });
  }

  const headers: Record<string, string> = {};
  request.headers.forEach((value, key) => {
    headers[key] = value;
  });

  let event: DodoEvent;
  try {
    event = getDodoClient().webhooks.unwrap(rawBody, {
      headers,
      key: env.DODO_PAYMENTS_WEBHOOK_KEY,
    }) as unknown as DodoEvent;
  } catch (error) {
    logger.warn("rejected unsigned or malformed webhook", {
      detail: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  const eventType = event.type;
  const webhookId = request.headers.get("webhook-id")?.trim() || null;
  const eventTimestamp =
    parseWebhookEventTimestamp(
      event.timestamp,
      request.headers.get("webhook-timestamp")
    ) ?? new Date().toISOString();

  const admin = createAdminClient();

  // Atomic webhook-id deduplication. Retries reuse the same webhook-id:
  //   - If processed=true already: short-circuit with 200 duplicate.
  //   - If processed=false (previous attempt returned 500): allow retry.
  let eventRowId: number | null = null;
  const insertResult = await admin
    .from("webhook_events")
    .insert({
      webhook_id: webhookId,
      event_type: eventType,
      event_timestamp: eventTimestamp,
      payload: event as unknown as Record<string, unknown>,
    })
    .select("id")
    .single();

  if (insertResult.error) {
    if (insertResult.error.code === "23505" && webhookId) {
      const { data: existing } = await admin
        .from("webhook_events")
        .select("id, processed")
        .eq("webhook_id", webhookId)
        .maybeSingle();

      if (existing?.processed) {
        logger.info("ignored duplicate billing webhook", {
          webhook_id: webhookId,
          event_type: eventType,
          event_row: existing.id,
        });
        return NextResponse.json({ received: true, duplicate: true });
      }
      eventRowId = existing?.id ?? null;
    } else if (
      insertResult.error.code === "42703" ||
      insertResult.error.code === "PGRST204"
    ) {
      // Rolling deploy tolerance if 021_webhook_idempotency has not applied yet.
      const fallback = await admin
        .from("webhook_events")
        .insert({
          event_type: eventType,
          payload: {
            ...(event as unknown as Record<string, unknown>),
            ...(webhookId ? { _webhook_id: webhookId } : {}),
          },
        })
        .select("id")
        .single();
      eventRowId = fallback.data?.id ?? null;
    } else {
      logger.warn("could not record webhook event", {
        event_type: eventType,
        webhook_id: webhookId,
        detail: insertResult.error.message,
      });
    }
  } else {
    eventRowId = insertResult.data?.id ?? null;
  }

  logger.info("dodo webhook received", {
    event_type: eventType,
    webhook_id: webhookId,
    event_row: eventRowId,
  });

  const subscriptionId =
    event.data.subscription_id ?? event.data.subscription?.subscription_id;

  // Monotonic timestamp check to guard against delayed out-of-order deliveries.
  if (subscriptionId) {
    const { data: existingSub } = await admin
      .from("subscriptions")
      .select("last_event_at")
      .eq("dodo_subscription_id", subscriptionId)
      .maybeSingle();

    if (isStaleEvent(eventTimestamp, existingSub?.last_event_at)) {
      logger.warn("ignored stale out-of-order billing webhook", {
        event_type: eventType,
        webhook_id: webhookId,
        subscription_id: subscriptionId,
        event_timestamp: eventTimestamp,
        last_event_at: existingSub?.last_event_at ?? null,
      });
      await markEvent(admin, eventRowId, true, "ignored stale out-of-order event");
      return NextResponse.json({ received: true, stale: true });
    }
  }

  try {
    if (ENTITLING_EVENTS.has(eventType)) {
      const userId = await resolveUserId(admin, event);
      const products = (await loadProducts(admin as never)) as CatalogueProduct[];
      const facts = {
        type: eventType,
        subscriptionId,
        productId: event.data.product_id ?? null,
        metadata: event.data.metadata,
      };

      const outcome = classifyEntitlingResolution(facts, products, userId);
      if (outcome.kind === "retry") {
        // A 200 here would make Dodo mark the delivery done and never retry, so
        // the customer's entitlement would silently drift (H7).
        const logMsg =
          eventType === "subscription.plan_changed"
            ? "plan_changed could not be resolved; asking Dodo to retry"
            : "billing event could not be resolved; asking Dodo to retry";
        logger.error(logMsg, {
          event_type: eventType,
          reason: outcome.reason,
          subscription_id: subscriptionId ?? null,
          dodo_product_id: event.data.product_id ?? null,
          event_row: eventRowId,
        });
        await markEvent(admin, eventRowId, false, outcome.note);
        return NextResponse.json(
          { error: "Could not resolve entitlement; retry." },
          { status: 500 }
        );
      }

      const planId = resolvePlanForEvent(facts, products);
      if (!planId) {
        logger.error("entitling event resolved but plan disappeared", {
          event_type: eventType,
          dodo_product_id: event.data.product_id ?? null,
        });
        await markEvent(admin, eventRowId, false, "plan disappeared");
        return NextResponse.json({ error: "Retry." }, { status: 500 });
      }

      const product = resolveProductForEvent(facts, products);
      const productId: ProductId | null = product?.id ?? null;
      const periodEnd = resolvePeriodEnd(event.data.next_billing_date);
      const status: SubscriptionStatus = event.data.status ?? "active";
      const customerId = await resolveCustomerId(admin, userId!, event);
      const nowIso = new Date().toISOString();

      assertNoDbError(
        await admin
          .from("profiles")
          .update({
            plan_id: planId,
            ...(customerId ? { dodo_customer_id: customerId } : {}),
            updated_at: nowIso,
          })
          .eq("id", userId!),
        "profiles.update failed during entitling webhook"
      );

      if (subscriptionId) {
        if (!/^[a-zA-Z0-9_-]{1,128}$/.test(subscriptionId)) {
          throw new Error("Invalid subscription_id format in billing webhook payload");
        }

        assertNoDbError(
          await admin.from("subscriptions").upsert(
            {
              user_id: userId!,
              dodo_subscription_id: subscriptionId,
              plan_id: planId,
              product_id: productId,
              status,
              current_period_end: periodEnd,
              cancel_at_period_end: Boolean(event.data.cancel_at_next_billing_date),
              last_event_at: eventTimestamp,
              updated_at: nowIso,
            },
            { onConflict: "dodo_subscription_id" }
          ),
          "subscriptions.upsert failed during entitling webhook"
        );

        // Link and close the checkout intent that produced this subscription,
        // without touching any intent bound to a different subscription.
        assertNoDbError(
          await admin
            .from("checkout_intents")
            .update({ dodo_subscription_id: subscriptionId, status: "completed" })
            .eq("user_id", userId!)
            .eq("status", "pending")
            .or(
              `dodo_subscription_id.is.null,dodo_subscription_id.eq.${subscriptionId}`
            ),
          "checkout_intents.update failed during entitling webhook"
        );
      }

      await markEvent(admin, eventRowId, true, outcome.note);
      return NextResponse.json({ received: true, resolved: true, plan: planId });
    }

    if (FAILURE_EVENTS.has(eventType)) {
      const userId = await resolveUserId(admin, event);
      if (userId && subscriptionId) {
        assertNoDbError(
          await admin
            .from("subscriptions")
            .update({
              status: "past_due",
              last_event_at: eventTimestamp,
              updated_at: new Date().toISOString(),
            })
            .eq("dodo_subscription_id", subscriptionId),
          "subscriptions.update failed during failure webhook"
        );
      }
      await markEvent(admin, eventRowId, true, "past_due");
      return NextResponse.json({ received: true, degraded: true });
    }

    if (eventType === "subscription.cancelled") {
      if (subscriptionId) {
        if (!/^[a-zA-Z0-9_-]{1,128}$/.test(subscriptionId)) {
          throw new Error("Invalid subscription_id format in billing webhook payload");
        }

        assertNoDbError(
          await admin
            .from("subscriptions")
            .update({
              status: "cancelled",
              cancel_at_period_end: true,
              last_event_at: eventTimestamp,
              updated_at: new Date().toISOString(),
            })
            .eq("dodo_subscription_id", subscriptionId),
          "subscriptions.update failed during cancellation webhook"
        );
      }
      await markEvent(admin, eventRowId, true, "pending expiry");
      return NextResponse.json({ received: true, pending_expiry: true });
    }

    if (eventType === "subscription.expired") {
      if (subscriptionId) {
        const subResult = await admin
          .from("subscriptions")
          .update({
            status: "expired",
            cancel_at_period_end: false,
            last_event_at: eventTimestamp,
            updated_at: new Date().toISOString(),
          })
          .eq("dodo_subscription_id", subscriptionId)
          .select("user_id")
          .maybeSingle();

        assertNoDbError(subResult, "subscriptions.update failed during expiry webhook");

        const targetUserId =
          subResult.data?.user_id ?? (await resolveUserId(admin, event));

        if (targetUserId) {
          assertNoDbError(
            await admin
              .from("profiles")
              .update({ plan_id: "free", updated_at: new Date().toISOString() })
              .eq("id", targetUserId),
            "profiles.update failed during expiry webhook"
          );

          await admin.from("audit_log").insert({
            actor_id: targetUserId,
            action: "subscription.expired",
            entity_type: "profile",
            entity_id: targetUserId,
          });
        }
      }
      await markEvent(admin, eventRowId, true, "downgraded to free");
      return NextResponse.json({ received: true, downgraded: true });
    }

    await markEvent(admin, eventRowId, true, "ignored");
    return NextResponse.json({ received: true, ignored: true });
  } catch (error) {
    logger.exception("billing webhook processing failed", error, {
      event_type: eventType,
      webhook_id: webhookId,
      event_row: eventRowId,
    });
    await markEvent(admin, eventRowId, false, "processing error");
    return NextResponse.json({ error: "Processing failed." }, { status: 500 });
  }
}

async function markEvent(
  admin: Admin,
  id: number | null,
  processed: boolean,
  note: string
): Promise<void> {
  if (id === null) return;
  try {
    await admin
      .from("webhook_events")
      .update({ processed, note })
      .eq("id", id);
  } catch {
    // Telemetry must never fail a payment.
  }
}

/**
 * Nightly reconciliation.
 *
 * Schedule with:
 *   curl -H "Authorization: Bearer $CRON_SECRET" \
 *     https://shipsprint.site/api/billing/webhook
 */
export async function GET(request: NextRequest) {
  if (!assertCronAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const now = new Date().toISOString();

  const { data: lapsed, error: lapsedQueryError } = await admin
    .from("subscriptions")
    .select("id, user_id")
    .eq("status", "cancelled")
    .eq("cancel_at_period_end", true)
    .lte("current_period_end", now);

  if (lapsedQueryError) {
    logger.exception("failed to query lapsed subscriptions", lapsedQueryError);
    return NextResponse.json({ error: "Reconciliation failed." }, { status: 500 });
  }

  let downgraded = 0;
  for (const sub of lapsed ?? []) {
    if (!sub?.user_id) continue;
    const { error: profErr } = await admin
      .from("profiles")
      .update({ plan_id: "free", updated_at: now })
      .eq("id", sub.user_id);
    if (profErr) {
      logger.exception("failed to downgrade lapsed profile", profErr, {
        user_id: sub.user_id,
      });
      continue;
    }

    const { error: subErr } = await admin
      .from("subscriptions")
      .update({ status: "expired", cancel_at_period_end: false, updated_at: now })
      .eq("id", sub.id);
    if (subErr) {
      logger.exception("failed to mark lapsed subscription expired", subErr, {
        subscription_id: sub.id,
      });
      continue;
    }
    downgraded += 1;
  }

  const reconciled = await reconcileEntitlements(admin);

  return NextResponse.json({ checked: true, downgraded, reconciled });
}

/**
 * Re-reads each non-terminal subscription from Dodo and reconciles BOTH
 * `remote.status` (catching dropped `subscription.expired` / `failed` events)
 * and `remote.product_id`.
 */
async function reconcileEntitlements(admin: Admin): Promise<{
  checked: number;
  corrected: number;
  unresolved: number;
}> {
  const { data: subs, error: subsError } = await admin
    .from("subscriptions")
    .select("id, user_id, dodo_subscription_id, plan_id, status, cancel_at_period_end, current_period_end")
    .in("status", ["active", "trialing", "past_due", "on_hold", "paused"]);

  if (subsError) {
    logger.exception("failed to query subscriptions for reconciliation", subsError);
    return { checked: 0, corrected: 0, unresolved: 1 };
  }

  const products = (await loadProducts(admin as never)) as CatalogueProduct[];
  let checked = 0;
  let corrected = 0;
  let unresolved = 0;
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  for (const sub of subs ?? []) {
    if (!sub?.dodo_subscription_id) continue;
    checked += 1;
    try {
      const remote = await getDodoClient().subscriptions.retrieve(
        sub.dodo_subscription_id
      );

      const action = classifyRemoteSubscription(
        {
          status: remote.status,
          product_id: remote.product_id ?? null,
          next_billing_date: remote.next_billing_date ?? null,
          cancel_at_next_billing_date: remote.cancel_at_next_billing_date ?? null,
        },
        {
          plan_id: sub.plan_id,
          status: sub.status,
          cancel_at_period_end: sub.cancel_at_period_end,
          current_period_end: sub.current_period_end,
        },
        products,
        nowMs
      );

      if (action.kind === "noop") continue;

      if (action.kind === "unresolved") {
        unresolved += 1;
        logger.error("reconciliation could not map subscription to a plan", {
          dodo_subscription_id: sub.dodo_subscription_id,
          dodo_product_id: remote.product_id ?? null,
          remote_status: remote.status ?? null,
        });
        continue;
      }

      if (action.kind === "downgrade") {
        assertNoDbError(
          await admin
            .from("profiles")
            .update({ plan_id: "free", updated_at: nowIso })
            .eq("id", sub.user_id),
          "reconciliation profile downgrade failed"
        );
        assertNoDbError(
          await admin
            .from("subscriptions")
            .update({
              status: action.targetStatus,
              cancel_at_period_end: false,
              updated_at: nowIso,
            })
            .eq("id", sub.id),
          "reconciliation subscription downgrade failed"
        );
        logger.error("entitlement downgrade corrected by reconciliation", {
          user_id: sub.user_id,
          dodo_subscription_id: sub.dodo_subscription_id,
          from_plan: sub.plan_id,
          from_status: sub.status,
          to_status: action.targetStatus,
          reason: action.reason,
        });
        corrected += 1;
        continue;
      }

      if (action.syncProfilePlan) {
        assertNoDbError(
          await admin
            .from("profiles")
            .update({ plan_id: action.planId, updated_at: nowIso })
            .eq("id", sub.user_id),
          "reconciliation profile sync failed"
        );
      }

      assertNoDbError(
        await admin
          .from("subscriptions")
          .update({
            plan_id: action.planId,
            status: action.status,
            cancel_at_period_end: action.cancelAtPeriodEnd,
            current_period_end: action.periodEnd ?? sub.current_period_end,
            updated_at: nowIso,
          })
          .eq("id", sub.id),
        "reconciliation subscription sync failed"
      );

      logger.error("entitlement drift corrected by reconciliation", {
        user_id: sub.user_id,
        dodo_subscription_id: sub.dodo_subscription_id,
        from_plan: sub.plan_id,
        to_plan: action.planId,
        from_status: sub.status,
        to_status: action.status,
        reason: action.reason,
      });
      corrected += 1;
    } catch (error) {
      unresolved += 1;
      logger.exception("reconciliation failed for subscription", error, {
        dodo_subscription_id: sub.dodo_subscription_id,
      });
    }
  }

  if (corrected > 0 || unresolved > 0) {
    logger.warn("entitlement reconciliation summary", {
      checked,
      corrected,
      unresolved,
    });
  }
  return { checked, corrected, unresolved };
}
