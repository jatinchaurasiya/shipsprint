import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Calendar, Clock } from "lucide-react";
import { MarketingHeader } from "@/components/marketing/marketing-header";
import { SiteFooter } from "@/components/brand/site-footer";
import {
  JsonLdScript,
  buildSubpageEntityGraph,
} from "@/components/seo/json-ld";
import { BLOG_POSTS } from "@/lib/blog-posts";
import { LEGAL_ENTITY } from "@/lib/legal-entity";
import { buildMarketingMetadata } from "@/lib/seo-metadata";

export const revalidate = 300;

export const metadata: Metadata = buildMarketingMetadata({
  title: "ShipSprint Blog — App Launch & Landing Page Guides",
  description:
    "Practical guides for indie iOS and Android developers: building high-converting app landing pages, Universal Links, privacy policies, and store review.",
  path: "/blog",
});

export default function BlogIndexPage() {
  return (
    <div className="min-h-screen bg-white font-sans text-[#131313] antialiased selection:bg-[#131313] selection:text-white dark:bg-zinc-950 dark:text-zinc-50 dark:selection:bg-zinc-50 dark:selection:text-zinc-950">
      <JsonLdScript
        data={buildSubpageEntityGraph([
          { name: "Home", url: `${LEGAL_ENTITY.website}/` },
          { name: "Blog", url: `${LEGAL_ENTITY.website}/blog` },
        ])}
      />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[500] focus:rounded-full focus:bg-[#131313] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      <MarketingHeader activePath="/blog" />

      <main
        id="main"
        className="mx-auto w-full max-w-6xl px-4 pt-12 pb-20 sm:px-6 md:pt-16 lg:px-8"
      >
        <div className="max-w-3xl">
          <p className="inline-flex rounded-full border border-zinc-200 bg-[#f7f7f7] px-3 py-1 text-[11px] font-semibold tracking-widest whitespace-nowrap text-[#505050] uppercase dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
            ShipSprint Blog
          </p>
          <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            App launch and landing page guides for indie makers.
          </h1>
          <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-[#505050] sm:text-lg dark:text-zinc-300">
            Straightforward checklists for shipping your iOS or Android app
            website, wiring App Store and Play Console legal pages, plus turning
            social visits into store downloads.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
          {BLOG_POSTS.map((post) => (
            <article
              key={post.slug}
              className="flex flex-col justify-between rounded-3xl border border-zinc-200 bg-[#f7f7f7] p-6 transition-colors hover:border-zinc-300 sm:p-7 dark:border-zinc-800 dark:bg-zinc-900/40 dark:hover:border-zinc-700"
            >
              <div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#505050] dark:text-zinc-400">
                  <span className="rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold tracking-wider text-[#262424] uppercase dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200">
                    {post.category}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    <time dateTime={post.publishedAt}>{post.publishedAt}</time>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{post.readTimeMinutes} min read</span>
                  </span>
                </div>

                <h2 className="mt-4 font-display text-xl font-semibold tracking-tight text-[#131313] sm:text-2xl dark:text-zinc-50">
                  <Link href={post.path} className="hover:underline">
                    {post.h1}
                  </Link>
                </h2>

                <p className="mt-3 text-sm leading-relaxed text-[#505050] dark:text-zinc-300">
                  {post.quickAnswer}
                </p>
              </div>

              <div className="mt-6">
                <Link
                  href={post.path}
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold tracking-wider text-blue-600 uppercase hover:underline dark:text-blue-400"
                >
                  <span>Read guide</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>

        <section className="mt-16 rounded-3xl bg-[#131313] p-8 text-white sm:p-10">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
                Ready to publish your mobile app page?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-300">
                Start free on a shipsprint.site subdomain with our single
                flagship layout, store badges plus hosted legal pages.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/signup"
                className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full bg-white px-6 py-2.5 text-xs font-semibold tracking-wider text-[#131313] uppercase transition-colors hover:bg-zinc-100"
              >
                <span>Start building free</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/tools/privacy-policy-generator"
                className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full border border-white/25 px-5 py-2.5 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:bg-white/10"
              >
                <span>Privacy generator</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
