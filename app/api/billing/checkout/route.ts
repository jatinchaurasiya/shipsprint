import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  createCheckout,
  dodoIsLive,
  loadProducts,
  ProductNotConfiguredError,
} from "@/lib/billing/dodo";
import { publicEnv } from "@/lib/env";
import { logger } from "@/lib/logger";
import { rateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { checkoutSchema, firstIssue } from "@/lib/validation";
import { isUpgrade, planRank } from "@/types/billing";
import type { PlanId } from "@/types/database";

/**
 * Starts a paid checkout.
 *
 * The previous version fell back to writing `plan_id` directly with the
 * service-role client whenever the Dodo client was unavailable — which included
 * the case where the API key was still a copied placeholder. That branch was
 * reachable in production and granted paid plans for free.
 *
 * There is no simulation path here. A missing or invalid Dodo configuration is
 * a 503, and development-only simulation lives in `/api/dev/simulate-upgrade`,
 * which returns 404 in production.
 *
 * The request names a `product_id` (a SKU such as `pro_yearly`), never a plan
 * id. The tier is derived from the catalogue, so a client cannot ask to be
 * charged for a cheap product and upgraded to an expensive tier.
 */

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limit = await rateLimit({
    identifier: user.id,
    bucket: "checkout",
    limit: 10,
    windowSeconds: 300,
  });
  if (!limit.success) {
    return NextResponse.json(
      { error: "Too many checkout attempts. Please wait a few minutes." },
      { status: 429, headers: rateLimitHeaders(limit) }
    );
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400 }
    );
  }

  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: firstIssue(parsed.error) }, { status: 400 });
  }

  const admin = createAdminClient();

  let products;
  try {
    products = await loadProducts(admin as never);
  } catch {
    return NextResponse.json(
      { error: "Billing is temporarily unavailable. Please try again shortly." },
      { status: 503 }
    );
  }

  const product = products.find((p) => p.id === parsed.data.product_id);
  if (!product) {
    return NextResponse.json(
      { error: "That plan is not available." },
      { status: 400 }
    );
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("plan_id, dodo_customer_id")
    .eq("id", user.id)
    .single();

  if (profileError && profileError.code !== "PGRST116") {
    logger.exception("failed to load profile for checkout", profileError, {
      user_id: user.id,
    });
    return NextResponse.json(
      { error: "Billing is temporarily unavailable. Please try again shortly." },
      { status: 503 }
    );
  }

  const currentPlan = (profile?.plan_id ?? "free") as PlanId;

  // Switching billing period on the same tier (e.g. monthly <-> yearly) is a
  // legitimate purchase, so only strictly lower-ranked tiers are blocked here.
  if (planRank(product.plan_id) < planRank(currentPlan)) {
    return NextResponse.json(
      {
        error: isUpgrade(currentPlan, product.plan_id)
          ? "That plan is not an upgrade from your current one."
          : "You are already on a higher plan. Use the billing portal to manage your subscription.",
      },
      { status: 409 }
    );
  }

  if (planRank(product.plan_id) === planRank(currentPlan) && currentPlan !== "free") {
    const { data: activeSub } = await admin
      .from("subscriptions")
      .select("product_id")
      .eq("user_id", user.id)
      .in("status", ["active", "trialing"])
      .limit(1)
      .maybeSingle();

    if (activeSub?.product_id === product.id) {
      return NextResponse.json(
        { error: "You are already subscribed to this billing plan." },
        { status: 409 }
      );
    }
  }

  let checkout;
  try {
    checkout = await createCheckout({
      userId: user.id,
      userEmail: user.email,
      userName: (user.user_metadata?.name as string | undefined) ?? null,
      existingCustomerId: profile?.dodo_customer_id ?? null,
      product,
      appUrl: publicEnv().NEXT_PUBLIC_APP_URL,
    });
  } catch (error) {
    if (error instanceof ProductNotConfiguredError) {
      logger.error("product has no dodo id", {
        product_id: error.productId,
        live: dodoIsLive(),
      });
      return NextResponse.json(
        { error: "That plan is not available right now. Please contact support." },
        { status: 503 }
      );
    }

    logger.exception("checkout session creation failed", error, {
      product_id: product.id,
      live: dodoIsLive(),
    });
    return NextResponse.json(
      { error: "Billing is temporarily unavailable. Please try again shortly." },
      { status: 503 }
    );
  }

  // The authoritative link from checkout back to user. The webhook resolves the
  // subscription through this rather than depending on metadata propagation.
  const { error: intentError } = await admin.from("checkout_intents").insert({
    user_id: user.id,
    product_id: product.id,
    plan_id: product.plan_id,
    dodo_checkout_session_id: checkout.sessionId,
    status: "pending",
  });

  if (intentError) {
    logger.exception("failed to record checkout intent", intentError, {
      user_id: user.id,
      session_id: checkout.sessionId,
    });
    return NextResponse.json(
      { error: "Could not start checkout session. Please try again." },
      { status: 500 }
    );
  }

  // Only persist dodo_customer_id if the user does not yet have one so an
  // abandoned secondary checkout never overwrites an active billing customer.
  if (!profile?.dodo_customer_id) {
    const { error: customerUpdateError } = await admin
      .from("profiles")
      .update({ dodo_customer_id: checkout.customerId })
      .eq("id", user.id)
      .is("dodo_customer_id", null);

    if (customerUpdateError) {
      logger.exception("failed to persist dodo customer id", customerUpdateError, {
        user_id: user.id,
      });
    }
  }

  return NextResponse.json({ url: checkout.checkoutUrl });
}
