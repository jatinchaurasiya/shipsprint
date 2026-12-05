import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { MarketingHeader } from "@/components/marketing/marketing-header";
import { SiteFooter } from "@/components/brand/site-footer";
import {
  JsonLdScript,
  buildSubpageEntityGraph,
} from "@/components/seo/json-ld";
import type { ComparePageData } from "@/lib/compare-pages";
import { LEGAL_ENTITY } from "@/lib/legal-entity";

export function ComparePageTemplate({ data }: { data: ComparePageData }) {
  return (
    <div className="min-h-screen bg-white font-sans text-[#131313] antialiased selection:bg-[#131313] selection:text-white dark:bg-zinc-950 dark:text-zinc-50 dark:selection:bg-zinc-50 dark:selection:text-zinc-950">
      <JsonLdScript
        data={buildSubpageEntityGraph([
          { name: "Home", url: `${LEGAL_ENTITY.website}/` },
          { name: `ShipSprint vs ${data.competitorName}`, url: `${LEGAL_ENTITY.website}${data.path}` },
        ])}
      />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[500] focus:rounded-full focus:bg-[#131313] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      <MarketingHeader />

      <main id="main" className="mx-auto w-full max-w-5xl px-4 pt-12 pb-20 sm:px-6 md:pt-16 lg:px-8">
        <div className="max-w-3xl">
          <p className="inline-flex rounded-full border border-zinc-200 bg-[#f7f7f7] px-3 py-1 text-[11px] font-semibold tracking-widest whitespace-nowrap text-[#505050] uppercase dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
            {data.eyebrow}
          </p>
          <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            {data.h1}
          </h1>
          <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-[#505050] sm:text-lg dark:text-zinc-300">
            {data.lead}
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href="/signup"
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full bg-[#131313] px-6 py-2.5 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:bg-black dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-white"
            >
              <span>Try ShipSprint free</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href="/pricing"
              className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full border border-zinc-300 px-5 py-2.5 text-xs font-semibold tracking-wider text-[#131313] uppercase transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-900"
            >
              <span>Compare all plans</span>
            </Link>
          </div>
        </div>

        {/* Verdict */}
        <section className="mt-12 rounded-3xl border border-zinc-200 bg-[#f7f7f7] p-6 sm:p-8 dark:border-zinc-800 dark:bg-zinc-900/40">
          <h2 className="font-display text-2xl font-semibold tracking-tight">
            {data.verdictTitle}
          </h2>
          <p className="mt-3 max-w-[68ch] text-sm leading-relaxed text-[#505050] sm:text-base dark:text-zinc-300">
            {data.verdictBody}
          </p>
        </section>

        {/* Side-by-side Table */}
        <section className="mt-12" aria-labelledby="compare-table-heading">
          <h2 id="compare-table-heading" className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
            Feature and pricing comparison
          </h2>
          <div className="mt-6 overflow-x-auto rounded-3xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800">
                  <th scope="col" className="px-6 py-4 font-semibold text-[#131313] dark:text-zinc-100">
                    Dimension
                  </th>
                  <th scope="col" className="px-6 py-4 font-semibold text-blue-600 dark:text-blue-400">
                    ShipSprint
                  </th>
                  <th scope="col" className="px-6 py-4 font-semibold text-[#131313] dark:text-zinc-100">
                    {data.competitorName}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {data.rows.map((row) => (
                  <tr key={row.dimension}>
                    <th scope="row" className="px-6 py-4 font-medium text-[#262424] dark:text-zinc-200">
                      {row.dimension}
                    </th>
                    <td className="px-6 py-4 text-[#131313] dark:text-zinc-100">
                      {row.shipsprint}
                    </td>
                    <td className="px-6 py-4 text-[#505050] dark:text-zinc-300">
                      {row.competitor}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Honest Fit Breakdown */}
        <section className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-3xl bg-[#131313] p-7 text-white">
            <h2 className="font-display text-xl font-semibold tracking-tight">
              When to pick ShipSprint
            </h2>
            <ul className="mt-5 space-y-3 text-sm leading-relaxed text-zinc-200">
              {data.chooseShipSprint.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl border border-zinc-200 bg-white p-7 dark:border-zinc-800 dark:bg-zinc-950">
            <h2 className="font-display text-xl font-semibold tracking-tight">
              When {data.competitorName} makes more sense
            </h2>
            <ul className="mt-5 space-y-3 text-sm leading-relaxed text-[#505050] dark:text-zinc-300">
              {data.chooseCompetitor.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* FAQs */}
        <section className="mt-14 border-t border-zinc-200 pt-12 dark:border-zinc-800">
          <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
            Common comparison questions
          </h2>
          <dl className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {data.faqs.map((faq) => (
              <div
                key={faq.id}
                className="rounded-3xl border border-zinc-200 bg-[#f7f7f7] p-6 dark:border-zinc-800 dark:bg-zinc-900/40"
              >
                <dt>
                  <h3 className="text-base font-semibold tracking-tight text-[#131313] dark:text-zinc-50">
                    {faq.q}
                  </h3>
                </dt>
                <dd className="mt-2.5 text-sm leading-relaxed text-[#505050] dark:text-zinc-300">
                  {faq.a}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-12 flex flex-wrap items-center gap-3 border-t border-zinc-200 pt-8 dark:border-zinc-800">
            <span className="text-xs font-semibold tracking-wider text-[#505050] uppercase dark:text-zinc-400">
              More comparisons:
            </span>
            {data.relatedLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="inline-flex min-h-[40px] items-center whitespace-nowrap rounded-full border border-zinc-200 bg-[#f7f7f7] px-4 py-1.5 text-xs font-medium text-[#131313] transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
