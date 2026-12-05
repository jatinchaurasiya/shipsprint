import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { MarketingHeader } from "@/components/marketing/marketing-header";
import { SiteFooter } from "@/components/brand/site-footer";
import {
  JsonLdScript,
  buildSubpageEntityGraph,
} from "@/components/seo/json-ld";
import { LEGAL_ENTITY } from "@/lib/legal-entity";
import { buildMarketingMetadata } from "@/lib/seo-metadata";

export const revalidate = 300;

export const metadata: Metadata = buildMarketingMetadata({
  title: "App Landing Page Examples & Layout — ShipSprint",
  description:
    "Inspect the flagship ShipSprint layout for iOS and Android app landing pages: hero stage, store badges, screenshots, and hosted legal routes.",
  path: "/examples",
});

const LAYOUT_SECTIONS = [
  {
    name: "01 · Hero stage & store badges",
    detail:
      "Opens with your app icon paired with a concise promise headline and primary App Store, Google Play, or TestFlight download buttons alongside your live iPhone screenshot.",
  },
  {
    name: "02 · Feature proof blocks",
    detail:
      "Alternating text and visual proof rows highlight your app's core workflows without cluttering mobile screens.",
  },
  {
    name: "03 · Email waitlist & release updates",
    detail:
      "Optional email capture block collects pre-launch beta testers or newsletter signups directly inside your dashboard.",
  },
  {
    name: "04 · Built-in Privacy, Terms & Support",
    detail:
      "Every published site maps /privacy, /terms, plus /support on the same domain so App Store Connect and Google Play review links stay organized.",
  },
];

export default function ExamplesPage() {
  return (
    <div className="min-h-screen bg-white font-sans text-[#131313] antialiased selection:bg-[#131313] selection:text-white dark:bg-zinc-950 dark:text-zinc-50 dark:selection:bg-zinc-50 dark:selection:text-zinc-950">
      <JsonLdScript
        data={buildSubpageEntityGraph([
          { name: "Home", url: `${LEGAL_ENTITY.website}/` },
          { name: "Examples & Layout", url: `${LEGAL_ENTITY.website}/examples` },
        ])}
      />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[500] focus:rounded-full focus:bg-[#131313] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      <MarketingHeader />

      <main id="main" className="mx-auto w-full max-w-6xl px-4 pt-12 pb-20 sm:px-6 md:pt-16 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 md:grid-cols-12">
          <div className="md:col-span-7">
            <p className="inline-flex rounded-full border border-zinc-200 bg-[#f7f7f7] px-3 py-1 text-[11px] font-semibold tracking-widest whitespace-nowrap text-[#505050] uppercase dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
              Flagship Layout
            </p>
            <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
              One flagship layout built for mobile app pages.
            </h1>
            <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-[#505050] sm:text-lg dark:text-zinc-300">
              ShipSprint uses one conversion-focused app landing page structure:
              the same design language used on shipsprint.site. Rather than
              picking among generic themes, you customize your icon and colors
              alongside feature blocks and store buttons inside one proven page.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/#how"
                className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full bg-[#131313] px-6 py-2.5 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:bg-black dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-white"
              >
                <span>Try the interactive preview</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/signup"
                className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full border border-zinc-300 px-5 py-2.5 text-xs font-semibold tracking-wider text-[#131313] uppercase transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-900"
              >
                <span>Create your page free</span>
              </Link>
            </div>
          </div>

          <div className="flex justify-center md:col-span-5">
            <div className="w-[210px] sm:w-[235px]">
              <Image
                src="/shipsprint-phone-mockup.png"
                alt="ShipSprint flagship mobile app landing page layout example"
                width={458}
                height={950}
                sizes="(max-width: 640px) 210px, 235px"
                className="h-auto w-full drop-shadow-[0_24px_48px_rgba(0,0,0,0.22)]"
                priority
                fetchPriority="high"
              />
            </div>
          </div>
        </div>

        {/* Anatomy of the single layout */}
        <section className="mt-16 border-t border-zinc-200 pt-12 dark:border-zinc-800">
          <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
            What every ShipSprint app page includes
          </h2>
          <p className="mt-2 max-w-[62ch] text-sm text-[#505050] sm:text-base dark:text-zinc-300">
            Every section is server-rendered for mobile and desktop widths and
            customizable directly in the browser editor.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
            {LAYOUT_SECTIONS.map((sec) => (
              <div
                key={sec.name}
                className="rounded-3xl border border-zinc-200 bg-[#f7f7f7] p-6 dark:border-zinc-800 dark:bg-zinc-900/40"
              >
                <h3 className="text-base font-semibold tracking-tight text-[#131313] dark:text-zinc-50">
                  {sec.name}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#505050] dark:text-zinc-300">
                  {sec.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Honest Showcase Invitation */}
        <section className="mt-14 rounded-3xl bg-[#131313] p-8 text-white sm:p-10">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
              Want your published app featured here?
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-zinc-300 sm:text-base">
              We do not publish fake placeholder case studies or invented app
              names. Once your mobile app page is live on ShipSprint, send your
              page URL and App Store or Google Play link to{" "}
              <a
                href={`mailto:${LEGAL_ENTITY.supportEmail}?subject=Feature%20my%20app%20on%20ShipSprint`}
                className="font-semibold text-blue-400 underline"
              >
                {LEGAL_ENTITY.supportEmail}
              </a>{" "}
              to be listed in the public maker directory.
            </p>
            <ul className="mt-5 space-y-2 text-xs text-zinc-300">
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 shrink-0 text-blue-400" aria-hidden="true" />
                <span>Free link back to your published app page and store listing</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 shrink-0 text-blue-400" aria-hidden="true" />
                <span>Only real, opt-in indie apps published with explicit permission</span>
              </li>
            </ul>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
