import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MarketingHeader } from "@/components/marketing/marketing-header";
import { SiteFooter } from "@/components/brand/site-footer";
import {
  JsonLdScript,
  buildSubpageEntityGraph,
} from "@/components/seo/json-ld";
import { FAQ_CATEGORIES } from "@/lib/faq-data";
import { LEGAL_ENTITY } from "@/lib/legal-entity";
import { buildMarketingMetadata } from "@/lib/seo-metadata";

export const revalidate = 300;

export const metadata: Metadata = buildMarketingMetadata({
  title: "ShipSprint FAQ — Pricing, Store Links & Custom Domains",
  description:
    "Clear answers on ShipSprint pricing, the free forever plan, App Store and Google Play badges, privacy policy URLs, and automatic custom domain SSL.",
  path: "/faq",
});

export default function FaqPage() {
  return (
    <div className="min-h-screen bg-white font-sans text-[#131313] antialiased selection:bg-[#131313] selection:text-white dark:bg-zinc-950 dark:text-zinc-50 dark:selection:bg-zinc-50 dark:selection:text-zinc-950">
      <JsonLdScript
        data={buildSubpageEntityGraph([
          { name: "Home", url: `${LEGAL_ENTITY.website}/` },
          { name: "FAQ", url: `${LEGAL_ENTITY.website}/faq` },
        ])}
      />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[500] focus:rounded-full focus:bg-[#131313] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      <MarketingHeader activePath="/faq" />

      <main id="main" className="mx-auto w-full max-w-5xl px-4 pt-12 pb-20 sm:px-6 md:pt-16 lg:px-8">
        <div className="max-w-3xl">
          <p className="inline-flex rounded-full border border-zinc-200 bg-[#f7f7f7] px-3 py-1 text-[11px] font-semibold tracking-widest whitespace-nowrap text-[#505050] uppercase dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
            FAQ
          </p>
          <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            Answers for indie app launches.
          </h1>
          <p className="mt-4 max-w-[62ch] text-base leading-relaxed text-[#505050] dark:text-zinc-300">
            Everything developers ask before publishing their mobile app landing
            page on ShipSprint, from free-plan limits and custom domains to App
            Store and Google Play privacy policy URLs.
          </p>

          <nav aria-label="FAQ topics" className="mt-7 flex flex-wrap gap-2">
            {FAQ_CATEGORIES.map((category) => (
              <a
                key={category.id}
                href={`#${category.id}`}
                className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full border border-zinc-200 bg-[#f7f7f7] px-4 py-2 text-xs font-medium text-[#262424] transition-colors hover:border-zinc-300 hover:bg-zinc-100 sm:min-h-0 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                {category.title}
              </a>
            ))}
          </nav>
        </div>

        <div className="mt-12 space-y-14">
          {FAQ_CATEGORIES.map((category) => (
            <section
              key={category.id}
              id={category.id}
              aria-labelledby={`${category.id}-heading`}
              className="scroll-mt-24 border-t border-zinc-200 pt-10 dark:border-zinc-800"
            >
              <h2
                id={`${category.id}-heading`}
                className="font-display text-2xl font-semibold tracking-tight sm:text-3xl"
              >
                {category.title}
              </h2>
              <p className="mt-2 max-w-[60ch] text-sm text-[#505050] dark:text-zinc-300">
                {category.description}
              </p>

              <dl className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
                {category.items.map((item) => (
                  <div
                    key={item.id}
                    id={item.id}
                    className="scroll-mt-24 rounded-3xl border border-zinc-200 bg-[#f7f7f7] p-6 dark:border-zinc-800 dark:bg-zinc-900/40"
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
          ))}
        </div>

        {/* Bottom CTA */}
        <section className="mt-16 rounded-3xl bg-[#131313] p-8 text-white sm:p-10">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
                Ready to publish your app page?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-300">
                Start free on a shipsprint.site subdomain, or compare paid
                custom-domain plans on the pricing page.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/signup"
                className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full bg-white px-5 py-2.5 text-xs font-semibold tracking-wider text-[#131313] uppercase transition-colors hover:bg-zinc-100"
              >
                <span>Start building free</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/pricing"
                className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full border border-zinc-700 px-5 py-2.5 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:bg-zinc-800"
              >
                View pricing
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
