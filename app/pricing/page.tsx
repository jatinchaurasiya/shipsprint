import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { MarketingHeader } from "@/components/marketing/marketing-header";
import { SiteFooter } from "@/components/brand/site-footer";
import {
  JsonLdScript,
  buildSubpageEntityGraph,
} from "@/components/seo/json-ld";
import { groupTiers } from "@/lib/catalogue";
import { PRICING_FAQS } from "@/lib/faq-data";
import { LEGAL_ENTITY } from "@/lib/legal-entity";
import { FREE_PLAN, PLAN_FEATURES, formatPrice, planForDisplay } from "@/lib/plans";
import { buildSoftwareOffers, getCatalogue } from "@/lib/pricing-data";
import { buildMarketingMetadata } from "@/lib/seo-metadata";
import { yearlySavingPercent } from "@/types/billing";

export const revalidate = 300;

export const metadata: Metadata = buildMarketingMetadata({
  title: "ShipSprint Pricing — Free & Paid App Landing Page Plans",
  description:
    "Compare ShipSprint Free ($0 forever), Basic ($3.99/mo), and Pro plans in USD. Launch your iOS and Android app landing page with custom domain SSL.",
  path: "/pricing",
});

function formatFeatureValue(value: boolean | number | string, label: string): string {
  if (typeof value === "number") return String(value);
  if (typeof value === "string") return value;
  return value ? `Included (${label})` : "Not included";
}

export default async function PricingPage() {
  const catalogue = await getCatalogue();
  const plans = catalogue.ok ? catalogue.plans : [];
  const products = catalogue.ok ? catalogue.products : [];
  const freePlan = plans.find((p) => p.id === "free") ?? FREE_PLAN;

  const { tiers, incomplete } = groupTiers(plans, products, planForDisplay);
  const pricingUnavailable = !catalogue.ok || incomplete.length > 0;
  const schemaOffers = buildSoftwareOffers(tiers);

  return (
    <div className="min-h-screen bg-white font-sans text-[#131313] antialiased selection:bg-[#131313] selection:text-white dark:bg-zinc-950 dark:text-zinc-50 dark:selection:bg-zinc-50 dark:selection:text-zinc-950">
      <JsonLdScript
        data={buildSubpageEntityGraph(
          [
            { name: "Home", url: `${LEGAL_ENTITY.website}/` },
            { name: "Pricing", url: `${LEGAL_ENTITY.website}/pricing` },
          ],
          schemaOffers
        )}
      />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[500] focus:rounded-full focus:bg-[#131313] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      <MarketingHeader activePath="/pricing" />

      <main id="main">
        {/* Hero Header */}
        <section className="mx-auto w-full max-w-6xl px-4 pt-12 pb-10 sm:px-6 md:pt-16 lg:px-8">
          <div className="max-w-3xl">
            <p className="inline-flex rounded-full border border-zinc-200 bg-[#f7f7f7] px-3 py-1 text-[11px] font-semibold tracking-widest whitespace-nowrap text-[#505050] uppercase dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
              Pricing
            </p>
            <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
              Simple pricing for app launches.
            </h1>
            <p className="mt-4 max-w-[62ch] text-base leading-relaxed text-[#505050] dark:text-zinc-300">
              Start free at $0 forever on a shipsprint.site subdomain, or
              upgrade when you need a custom domain with automatic SSL,
              analytics, and blog pages. Every plan uses our flagship mobile app
              landing page layout. All prices are in USD.
            </p>
            {pricingUnavailable && (
              <p
                role="status"
                className="mt-5 max-w-[62ch] rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
              >
                Live pricing could not be loaded right now. Plan features are
                shown below; prices and upgrade links will return shortly. If
                you already have a subscription, nothing changes.
              </p>
            )}
          </div>

          {/* Plan Cards */}
          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            {/* Free Tier */}
            <div className="flex min-w-0 flex-col justify-between rounded-3xl border border-zinc-200 bg-white p-7 dark:border-zinc-800 dark:bg-zinc-950">
              <div className="min-w-0">
                <p className="text-xs font-semibold tracking-wider text-[#505050] uppercase dark:text-zinc-400">
                  Free
                </p>
                <p className="mt-2 flex items-baseline gap-1">
                  <span className="font-display text-4xl font-semibold tracking-tight">$0</span>
                  <span className="text-xs whitespace-nowrap text-[#505050] dark:text-zinc-400">/ forever</span>
                </p>
                <p className="mt-2 text-xs text-[#505050] dark:text-zinc-400">
                  {freePlan.tagline}
                </p>
                <ul className="mt-6 space-y-3 text-[13px] text-[#262424] dark:text-zinc-200">
                  {PLAN_FEATURES.map((feature) => {
                    const value = feature.get(freePlan);
                    return (
                      <li key={feature.label} className="flex items-center gap-2.5">
                        {value ? (
                          <Check className="h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
                        ) : (
                          <span className="w-4 shrink-0 text-center" aria-hidden="true">
                            –
                          </span>
                        )}
                        <span className={value ? "" : "text-[#505050] dark:text-zinc-400"}>
                          {typeof value === "number"
                            ? `${feature.label} (${value})`
                            : typeof value === "string"
                              ? value
                              : feature.label}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
              <div className="mt-8">
                <Link
                  href="/signup"
                  data-ml-goal="pricing_cta"
                  data-ml-goal-plan="free"
                  className="inline-flex min-h-[44px] w-full items-center justify-center whitespace-nowrap rounded-full border border-zinc-300 bg-white px-4 py-2.5 text-[13px] font-medium text-[#131313] transition-colors hover:bg-zinc-50 active:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:hover:bg-zinc-800"
                >
                  Get started free
                </Link>
              </div>
            </div>

            {/* Paid Tiers */}
            {tiers.map((tier) => {
              const isPro = tier.plan.id === "pro";
              const priced = Boolean(tier.monthly && tier.yearly);
              const savingPercent =
                tier.monthly && tier.yearly
                  ? yearlySavingPercent(
                      tier.monthly.price_cents,
                      tier.yearly.price_cents
                    )
                  : 0;

              return (
                <div
                  key={tier.plan.id}
                  className={
                    isPro
                      ? "relative flex min-w-0 flex-col justify-between rounded-3xl bg-[#131313] p-7 text-white"
                      : "flex min-w-0 flex-col justify-between rounded-3xl border border-zinc-200 bg-white p-7 dark:border-zinc-800 dark:bg-zinc-950"
                  }
                >
                  {isPro && (
                    <p className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-blue-600 px-3 py-0.5 text-[10px] font-semibold tracking-wide whitespace-nowrap text-white uppercase">
                      Most popular
                    </p>
                  )}
                  <div className="min-w-0">
                    <p
                      className={`text-xs font-semibold tracking-wider uppercase ${
                        isPro ? "text-blue-400" : "text-[#505050] dark:text-zinc-400"
                      }`}
                    >
                      {tier.plan.name}
                    </p>
                    {tier.monthly && tier.yearly ? (
                      <>
                        <p className="mt-2 flex items-baseline gap-1">
                          <span className="font-display text-4xl font-semibold tracking-tight">
                            {formatPrice(tier.monthly.price_cents)}
                          </span>
                          <span className={`text-xs whitespace-nowrap ${isPro ? "text-zinc-400" : "text-[#505050]"}`}>
                            / month USD
                          </span>
                        </p>
                        <p className={`mt-1 text-[11px] ${isPro ? "text-zinc-400" : "text-[#505050]"}`}>
                          or {formatPrice(tier.yearly.price_cents)}/year
                          {savingPercent ? ` — save ${savingPercent}%` : ""}
                        </p>
                      </>
                    ) : (
                      <p
                        className={`mt-2 rounded-xl border px-3 py-2 text-xs ${
                          isPro
                            ? "border-zinc-700 bg-zinc-900 text-zinc-300"
                            : "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
                        }`}
                      >
                        Price temporarily unavailable. You can still create an
                        account and choose a plan after signing in.
                      </p>
                    )}
                    <p className={`mt-3 text-xs ${isPro ? "text-zinc-300" : "text-[#505050] dark:text-zinc-400"}`}>
                      {tier.plan.tagline}
                    </p>
                    <ul className={`mt-6 space-y-3 text-[13px] ${isPro ? "text-zinc-100" : "text-[#262424] dark:text-zinc-200"}`}>
                      {PLAN_FEATURES.map((feature) => {
                        const value = feature.get(tier.plan);
                        return (
                          <li key={feature.label} className="flex items-center gap-2.5">
                            {value ? (
                              <Check className={`h-4 w-4 shrink-0 ${isPro ? "text-blue-400" : "text-blue-600"}`} aria-hidden="true" />
                            ) : (
                              <span className="w-4 shrink-0 text-center" aria-hidden="true">
                                –
                              </span>
                            )}
                            <span className={value ? "" : "text-zinc-500 dark:text-zinc-400"}>
                              {typeof value === "number"
                                ? `${feature.label} (${value})`
                                : typeof value === "string"
                                  ? value
                                  : feature.label}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                  <div className="mt-8">
                    <Link
                      href={tier.yearly ? `/signup?plan=${tier.yearly.id}` : "/signup"}
                      data-ml-goal="pricing_cta"
                      data-ml-goal-plan={tier.plan.id}
                      className={
                        isPro
                          ? "inline-flex min-h-[44px] w-full items-center justify-center whitespace-nowrap rounded-full bg-blue-600 px-4 py-2.5 text-[13px] font-medium text-white transition-colors hover:bg-blue-700 active:bg-blue-700"
                          : "inline-flex min-h-[44px] w-full items-center justify-center whitespace-nowrap rounded-full border border-zinc-300 bg-white px-4 py-2.5 text-[13px] font-medium text-[#131313] transition-colors hover:bg-zinc-50 active:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:hover:bg-zinc-800"
                      }
                    >
                      {priced ? `Get ${tier.plan.name}` : `Sign up for ${tier.plan.name}`}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Full Plan Comparison Table */}
        <section
          aria-labelledby="plan-comparison-heading"
          className="border-t border-zinc-200 bg-[#f7f7f7] py-16 dark:border-zinc-800 dark:bg-zinc-900/30"
        >
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
            <h2
              id="plan-comparison-heading"
              className="font-display text-2xl font-semibold tracking-tight sm:text-3xl"
            >
              Full plan comparison
            </h2>
            <p className="mt-2 max-w-[60ch] text-sm text-[#505050] dark:text-zinc-300">
              Every limit below matches what your ShipSprint account enforces in
              the editor, custom domain settings, and analytics dashboard.
            </p>

            <div className="mt-8 overflow-x-auto rounded-3xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-zinc-800">
                    <th scope="col" className="px-6 py-4 font-semibold text-[#131313] dark:text-zinc-100">
                      Capability
                    </th>
                    <th scope="col" className="px-6 py-4 font-semibold text-[#131313] dark:text-zinc-100">
                      Free
                    </th>
                    {tiers.map((t) => (
                      <th key={t.plan.id} scope="col" className="px-6 py-4 font-semibold text-[#131313] dark:text-zinc-100">
                        {t.plan.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {PLAN_FEATURES.map((feature) => (
                    <tr key={feature.label}>
                      <th scope="row" className="px-6 py-3.5 font-medium text-[#262424] dark:text-zinc-200">
                        {feature.label}
                      </th>
                      <td className="px-6 py-3.5 text-[#505050] dark:text-zinc-300">
                        {formatFeatureValue(feature.get(freePlan), feature.label)}
                      </td>
                      {tiers.map((t) => {
                        const val = feature.get(t.plan);
                        return (
                          <td key={t.plan.id} className="px-6 py-3.5 text-[#505050] dark:text-zinc-300">
                            {formatFeatureValue(val, feature.label)}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Billing & Plan FAQ */}
        <section
          aria-labelledby="billing-faq-heading"
          className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 md:py-20 lg:px-8"
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2
                id="billing-faq-heading"
                className="font-display text-2xl font-semibold tracking-tight sm:text-3xl"
              >
                Billing and plan questions
              </h2>
              <p className="mt-2 max-w-[58ch] text-sm text-[#505050] dark:text-zinc-300">
                Answers about our Free plan and subscription upgrades alongside
                Merchant of Record tax billing.
              </p>
            </div>
            <Link
              href="/faq"
              className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full border border-zinc-300 px-5 py-2 text-xs font-semibold text-[#131313] transition-colors hover:bg-zinc-50 sm:min-h-0 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-900"
            >
              Read all FAQs
            </Link>
          </div>

          <dl className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            {PRICING_FAQS.map((item) => (
              <div
                key={item.id}
                className="rounded-3xl border border-zinc-200 bg-[#f7f7f7] p-6 dark:border-zinc-800 dark:bg-zinc-900/40"
              >
                <dt>
                  <h3 className="text-base font-semibold tracking-tight text-[#131313] dark:text-zinc-50">
                    {item.q}
                  </h3>
                </dt>
                <dd className="mt-2.5 text-sm leading-relaxed text-[#505050] dark:text-zinc-300">
                  {item.a}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
