import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { MarketingHeader } from "@/components/marketing/marketing-header";
import { SiteFooter } from "@/components/brand/site-footer";
import {
  JsonLdScript,
  buildItemListEntityGraph,
} from "@/components/seo/json-ld";
import type { BestPageData } from "@/lib/best-pages";
import { LEGAL_ENTITY } from "@/lib/legal-entity";

export function RoundupPageTemplate({ data }: { data: BestPageData }) {
  const fullUrl = `${LEGAL_ENTITY.website}${data.path}`;

  return (
    <div className="min-h-screen bg-white font-sans text-[#131313] antialiased selection:bg-[#131313] selection:text-white dark:bg-zinc-950 dark:text-zinc-50 dark:selection:bg-zinc-50 dark:selection:text-zinc-950">
      <JsonLdScript
        data={buildItemListEntityGraph({
          items: [
            { name: "Home", url: `${LEGAL_ENTITY.website}/` },
            { name: data.h1, url: fullUrl },
          ],
          listName: data.h1,
          listUrl: fullUrl,
          listItems: data.items.map((item) => ({
            name: item.name,
            description: item.summary,
            url: item.compareHref ? `${LEGAL_ENTITY.website}${item.compareHref}` : undefined,
          })),
        })}
      />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[500] focus:rounded-full focus:bg-[#131313] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      <MarketingHeader />

      <main
        id="main"
        className="mx-auto w-full max-w-5xl px-4 pt-12 pb-20 sm:px-6 md:pt-16 lg:px-8"
      >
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
          <p className="mt-3 text-xs leading-relaxed text-[#505050] dark:text-zinc-400">
            {data.disclosureNote}
          </p>
        </div>

        {/* Quick answer block */}
        <section className="mt-10 rounded-3xl border border-blue-200 bg-blue-50/70 p-6 sm:p-8 dark:border-blue-900/60 dark:bg-blue-950/30">
          <h2 className="font-display text-xl font-semibold tracking-tight sm:text-2xl">
            {data.quickPickHeading}
          </h2>
          <p className="mt-3 max-w-[68ch] text-sm leading-relaxed text-[#131313] sm:text-base dark:text-zinc-100">
            {data.quickPickBody}
          </p>
        </section>

        {/* Summary comparison table */}
        <section className="mt-12" aria-labelledby="roundup-table-heading">
          <h2
            id="roundup-table-heading"
            className="font-display text-2xl font-semibold tracking-tight sm:text-3xl"
          >
            Quick side-by-side overview
          </h2>
          <div className="mt-6 overflow-x-auto rounded-3xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800">
                  <th scope="col" className="px-5 py-4 font-semibold">Builder</th>
                  <th scope="col" className="px-5 py-4 font-semibold">Free plan</th>
                  <th scope="col" className="px-5 py-4 font-semibold">Paid entry</th>
                  <th scope="col" className="px-5 py-4 font-semibold">App Store setup</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {data.items.map((item) => (
                  <tr key={item.name}>
                    <th scope="row" className="px-5 py-4 font-semibold text-[#131313] dark:text-zinc-100">
                      {item.rank}. {item.name}
                    </th>
                    <td className="px-5 py-4 text-[#505050] dark:text-zinc-300">{item.freeTier}</td>
                    <td className="px-5 py-4 text-[#505050] dark:text-zinc-300">{item.paidStartingPrice}</td>
                    <td className="px-5 py-4 text-[#505050] dark:text-zinc-300">{item.appStoreReady}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Ranked cards */}
        <section className="mt-12 space-y-6" aria-label="Detailed reviews">
          {data.items.map((item) => (
            <article
              key={item.name}
              className="rounded-3xl border border-zinc-200 bg-[#f7f7f7] p-6 sm:p-8 dark:border-zinc-800 dark:bg-zinc-900/40"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold tracking-wider text-blue-600 uppercase dark:text-blue-400">
                    #{item.rank} · {item.bestFor}
                  </span>
                  <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#131313] dark:text-zinc-50">
                    {item.name}
                  </h2>
                </div>
                {item.compareHref && item.compareLabel && (
                  <Link
                    href={item.compareHref}
                    className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-[#131313] transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-zinc-900"
                  >
                    <span>{item.compareLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                )}
              </div>

              <p className="mt-4 max-w-[68ch] text-sm leading-relaxed text-[#505050] sm:text-base dark:text-zinc-300">
                {item.summary}
              </p>

              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
                  <p className="text-xs font-semibold tracking-wider text-[#505050] uppercase dark:text-zinc-400">
                    Strengths
                  </p>
                  <ul className="mt-2.5 space-y-2 text-sm text-[#262424] dark:text-zinc-200">
                    {item.pros.map((pro) => (
                      <li key={pro} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                        <span>{pro}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
                  <p className="text-xs font-semibold tracking-wider text-[#505050] uppercase dark:text-zinc-400">
                    Trade-off
                  </p>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#505050] dark:text-zinc-300">
                    {item.tradeOff}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </section>

        {/* FAQs */}
        <section className="mt-14 border-t border-zinc-200 pt-12 dark:border-zinc-800">
          <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
            Frequently asked questions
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
        </section>

        {/* Related */}
        <section className="mt-12 border-t border-zinc-200 pt-10 dark:border-zinc-800">
          <h2 className="text-sm font-semibold tracking-wider text-[#505050] uppercase dark:text-zinc-400">
            More comparisons and guides
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {data.relatedLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="flex min-h-[44px] items-center justify-between rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-sm font-medium text-[#131313] transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-zinc-900"
              >
                <span>{link.label}</span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#505050]" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
