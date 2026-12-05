import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MarketingHeader } from "@/components/marketing/marketing-header";
import { SiteFooter } from "@/components/brand/site-footer";
import {
  JsonLdScript,
  buildSubpageEntityGraph,
} from "@/components/seo/json-ld";
import { CONTACT_MAILTO, LEGAL_ENTITY } from "@/lib/legal-entity";
import { buildMarketingMetadata } from "@/lib/seo-metadata";

export const revalidate = 300;

export const metadata: Metadata = buildMarketingMetadata({
  title: "About ShipSprint — Operator, Story & Brand Identity",
  description:
    "Meet the operator behind ShipSprint (Jatin Chaurasiya, ShipSprint Operations in India), why we built one flagship layout, plus contact info.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-white font-sans text-[#131313] antialiased selection:bg-[#131313] selection:text-white dark:bg-zinc-950 dark:text-zinc-50 dark:selection:bg-zinc-50 dark:selection:text-zinc-950">
      <JsonLdScript
        data={buildSubpageEntityGraph([
          { name: "Home", url: `${LEGAL_ENTITY.website}/` },
          { name: "About", url: `${LEGAL_ENTITY.website}/about` },
        ])}
      />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[500] focus:rounded-full focus:bg-[#131313] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      <MarketingHeader />

      <main id="main" className="mx-auto w-full max-w-4xl px-4 pt-12 pb-20 sm:px-6 md:pt-16 lg:px-8">
        <p className="inline-flex rounded-full border border-zinc-200 bg-[#f7f7f7] px-3 py-1 text-[11px] font-semibold tracking-widest whitespace-nowrap text-[#505050] uppercase dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
          About ShipSprint
        </p>
        <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          Built for indie mobile developers who want to ship fast.
        </h1>
        <p className="mt-5 text-base leading-relaxed text-[#505050] sm:text-lg dark:text-zinc-300">
          ShipSprint (shipsprint.site) is a no-code app landing page builder
          created and operated by{" "}
          <strong className="font-semibold text-[#131313] dark:text-zinc-100">
            {LEGAL_ENTITY.operatorName}
          </strong>{" "}
          (independent developer trading as{" "}
          <strong className="font-semibold text-[#131313] dark:text-zinc-100">
            {LEGAL_ENTITY.tradingName}
          </strong>{" "}
          in {LEGAL_ENTITY.country}).
        </p>

        <div className="mt-10 space-y-8 border-t border-zinc-200 pt-10 dark:border-zinc-800">
          <section>
            <h2 className="font-display text-2xl font-semibold tracking-tight">
              Why one flagship layout
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#505050] sm:text-base dark:text-zinc-300">
              After shipping mobile apps, the website step always dragged out
              releases: picking a template, sizing phone frames, and hosting
              App Store privacy policy pages while wiring SSL certificates.
              Instead of offering dozens of generic website templates,
              ShipSprint focuses on one flagship mobile-app landing page layout
              that works cleanly on phones and desktops from day one.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-semibold tracking-tight">
              Brand identity &amp; disambiguation
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#505050] sm:text-base dark:text-zinc-300">
              ShipSprint at{" "}
              <strong className="font-semibold text-[#131313] dark:text-zinc-100">
                shipsprint.site
              </strong>{" "}
              is strictly a no-code landing page builder for iOS and Android
              mobile apps. It is not affiliated with project-management
              software, software agencies, or unrelated developer CLI tools that
              share a similar name. Paid subscriptions are processed by our
              Merchant of Record, {LEGAL_ENTITY.merchantOfRecord}.
            </p>
          </section>

          <section className="rounded-3xl border border-zinc-200 bg-[#f7f7f7] p-6 sm:p-8 dark:border-zinc-800 dark:bg-zinc-900/40">
            <h2 className="font-display text-xl font-semibold tracking-tight">
              Verified operator &amp; contact details
            </h2>
            <dl className="mt-5 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold tracking-wider text-[#505050] uppercase dark:text-zinc-400">
                  Product &amp; Domain
                </dt>
                <dd className="mt-1 font-medium">
                  ShipSprint — https://shipsprint.site/
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold tracking-wider text-[#505050] uppercase dark:text-zinc-400">
                  Founder &amp; Operator
                </dt>
                <dd className="mt-1 font-medium">
                  {LEGAL_ENTITY.operatorName} ({LEGAL_ENTITY.tradingName}, {LEGAL_ENTITY.country})
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold tracking-wider text-[#505050] uppercase dark:text-zinc-400">
                  Support Email
                </dt>
                <dd className="mt-1">
                  <a href={CONTACT_MAILTO.support} className="font-medium text-blue-600 hover:underline dark:text-blue-400">
                    {LEGAL_ENTITY.supportEmail}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold tracking-wider text-[#505050] uppercase dark:text-zinc-400">
                  Legal &amp; Privacy Email
                </dt>
                <dd className="mt-1">
                  <a href={CONTACT_MAILTO.legal} className="font-medium text-blue-600 hover:underline dark:text-blue-400">
                    {LEGAL_ENTITY.legalEmail}
                  </a>
                </dd>
              </div>
            </dl>
            <p className="mt-5 text-xs text-[#505050] dark:text-zinc-400">
              Full statutory provider details are published in our{" "}
              <Link href="/imprint" className="font-semibold text-blue-600 hover:underline dark:text-blue-400">
                Imprint / Legal Notice
              </Link>
              . Official GitHub, X, LinkedIn, plus Product Hunt links will be
              added here as brand profiles go live.
            </p>
          </section>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/signup"
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full bg-[#131313] px-6 py-2.5 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:bg-black dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-white"
            >
              <span>Build your app page free</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href="/pricing"
              className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full border border-zinc-300 px-5 py-2.5 text-xs font-semibold tracking-wider text-[#131313] uppercase transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-900"
            >
              <span>Compare plans</span>
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
