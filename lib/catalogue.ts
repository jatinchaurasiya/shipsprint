import "server-only";

import { createClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";
import { logger } from "@/lib/logger";
import { FREE_PLAN } from "@/lib/plans";
import { createTimedFetch } from "@/lib/supabase/fetch";
import type { Plan, Product } from "@/types/database";

/**
 * Public pricing catalogue.
 *
 * `plans` and `products` are reference data with anon-readable SELECT
 * policies, so this uses the public anon key rather than the cookie-bound user
 * client. Two consequences that matter:
 *
 *   1. `next build` succeeds without secrets. The homepage calls this during
 *      prerendering, and a cookie-bound Supabase client throws when
 *      NEXT_PUBLIC_* is absent.
 *
 *   2. The marketing page does not vary per user, so it can be statically
 *      rendered and revalidated rather than made fully dynamic.
 *
 * M1: a failure is NOT the same as an empty catalogue. The previous version
 * returned `{plans: [], products: []}` for both, so a database outage rendered
 * a cached pricing page with only the free tier and no error. Every outcome is
 * now explicit (`ok: false` with a reason), the PostgREST `.error` field is
 * inspected, and the page shows an unavailable state instead of free-only.
 */
export type CatalogueFailureReason = "not_configured" | "fetch_failed";

export type CatalogueResult =
  | { ok: true; plans: Plan[]; products: Product[] }
  | { ok: false; reason: CatalogueFailureReason; detail: string };

/** Shape of a PostgREST response as far as this module cares. */
export interface CatalogueQueryResult<T> {
  data: T[] | null;
  error: { message: string } | null;
}

/**
 * Classifies the two query responses into a single result.
 *
 * Exported for tests: the M1 bug was that `.error` was never inspected, so a
 * failed query was indistinguishable from an empty catalogue.
 */
export function classifyCatalogueResponses(
  plansResult: CatalogueQueryResult<Plan>,
  productsResult: CatalogueQueryResult<Product>
): CatalogueResult {
  const error = plansResult.error ?? productsResult.error;
  if (error) {
    return { ok: false, reason: "fetch_failed", detail: error.message };
  }

  return {
    ok: true,
    plans: plansResult.data ?? [],
    products: productsResult.data ?? [],
  };
}

export async function fetchCatalogue(): Promise<CatalogueResult> {
  let url: string;
  let anonKey: string;
  try {
    ({ NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_ANON_KEY: anonKey } =
      publicEnv());
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    logger.error("catalogue unavailable: env not configured", { detail });
    return { ok: false, reason: "not_configured", detail };
  }

  const supabase = createClient(url, anonKey, {
    global: { fetch: createTimedFetch() },
    auth: { autoRefreshToken: false, persistSession: false },
  });

  try {
    const [plansResult, productsResult] = await Promise.all([
      supabase
        .from("plans")
        .select("*")
        .eq("is_active", true)
        .order("sort_order"),
      supabase
        .from("products")
        .select(
          "id, plan_id, billing_period, name, price_cents, dodo_product_id, is_active, sort_order"
        )
        .eq("is_active", true)
        .order("sort_order"),
    ]);

    const result = classifyCatalogueResponses(
      plansResult as CatalogueQueryResult<Plan>,
      productsResult as CatalogueQueryResult<Product>
    );

    if (!result.ok) {
      logger.error("catalogue fetch failed", { detail: result.detail });
    }

    return result;
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    logger.exception("catalogue fetch threw", error);
    return { ok: false, reason: "fetch_failed", detail };
  }
}

export interface PricingTier {
  plan: Plan;
  /** Present only when the catalogue returned the SKU. */
  monthly?: Product;
  /** Present only when the catalogue returned the SKU. */
  yearly?: Product;
}

export interface TiersResult {
  /** Always contains Basic and Pro so the cards render during an outage. */
  tiers: PricingTier[];
  /** Paid tiers whose monthly or yearly SKU is missing. */
  incomplete: ("basic" | "pro")[];
}

/**
 * Groups the SKUs into display tiers.
 *
 * M1: a tier is never silently dropped. The plan card always renders (from the
 * database row or the display snapshot), and `incomplete` tells the page that
 * the price is unavailable so it can say so instead of hiding the tier.
 */
export function groupTiers(
  plans: Plan[],
  products: Product[],
  planForDisplay: (id: "basic" | "pro") => Plan
): TiersResult {
  const tiers: PricingTier[] = [];
  const incomplete: ("basic" | "pro")[] = [];

  for (const id of ["basic", "pro"] as const) {
    const monthly = products.find(
      (p) => p.plan_id === id && p.billing_period === "monthly"
    );
    const yearly = products.find(
      (p) => p.plan_id === id && p.billing_period === "yearly"
    );

    if (!monthly || !yearly) incomplete.push(id);

    tiers.push({
      plan: plans.find((p) => p.id === id) ?? planForDisplay(id),
      monthly,
      yearly,
    });
  }

  return { tiers, incomplete };
}

export { FREE_PLAN };
