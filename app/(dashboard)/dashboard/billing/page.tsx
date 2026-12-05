import {
  createClient,
  extractPlan,
  getProfileWithPlan,
  getServerUser,
} from "@/lib/supabase/server";
import { BillingView } from "@/components/billing/billing-view";
import type { Profile, Subscription, Product } from "@/types/database";
import { FREE_PLAN } from "@/lib/plans";

export const dynamic = "force-dynamic";

/**
 * Billing page.
 *
 * Prices and features are read from the database, not hardcoded.
 */
export default async function BillingPage() {
  const user = await getServerUser();

  if (!user) {
    return <BillingView profile={null} currentPlan={FREE_PLAN} products={[]} subscription={null} siteCount={0} />;
  }

  const supabase = await createClient();

  // `getProfileWithPlan` shares DashboardLayout's cached profile query, while
  // products, active subscription, and site count run concurrently.
  const [profile, { data: products }, { data: subscription }, { count: siteCount }] =
    await Promise.all([
      getProfileWithPlan(user.id),
      supabase
        .from("products")
        .select("id, plan_id, billing_period, name, price_cents, is_active, sort_order")
        .eq("is_active", true)
        .order("sort_order"),
      supabase
        .from("subscriptions")
        .select("*")
        .eq("user_id", user.id)
        .in("status", ["active", "trialing", "past_due", "on_hold", "paused"])
        .order("current_period_end", { ascending: false, nullsFirst: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("sites")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id),
    ]);

  const currentPlan = extractPlan(profile);

  return (
    <BillingView
      profile={(profile as Profile) || null}
      currentPlan={currentPlan}
      products={(products as Product[]) || []}
      subscription={(subscription as Subscription) || null}
      siteCount={siteCount || 0}
    />
  );
}
