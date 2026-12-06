import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Calendar, Clock } from "lucide-react";
import { MarketingHeader } from "@/components/marketing/marketing-header";
import { SiteFooter } from "@/components/brand/site-footer";
import {
  JsonLdScript,
  buildArticleEntityGraph,
} from "@/components/seo/json-ld";
import { BLOG_POSTS, getBlogPostBySlug } from "@/lib/blog-posts";
import { LEGAL_ENTITY } from "@/lib/legal-entity";
import { buildMarketingMetadata } from "@/lib/seo-metadata";

export const revalidate = 300;

export function generateStaticParams() {
  return BLOG_POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata(props: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await props.params;
  const post = getBlogPostBySlug(slug);
  if (!post) return {};

  return buildMarketingMetadata({
    title: post.titleTag,
    description: post.metaDescription,
    path: post.path,
    type: "article",
    publishedTime: post.publishedAt,
    modifiedTime: post.updatedAt,
    authors: [LEGAL_ENTITY.operatorName],
  });
}

export default async function BlogPostPage(props: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await props.params;
  const post = getBlogPostBySlug(slug);
  if (!post) notFound();

  const fullUrl = `${LEGAL_ENTITY.website}${post.path}`;

  return (
    <div className="min-h-screen bg-white font-sans text-[#131313] antialiased selection:bg-[#131313] selection:text-white dark:bg-zinc-950 dark:text-zinc-50 dark:selection:bg-zinc-50 dark:selection:text-zinc-950">
      <JsonLdScript
        data={buildArticleEntityGraph({
          items: [
            { name: "Home", url: `${LEGAL_ENTITY.website}/` },
            { name: "Blog", url: `${LEGAL_ENTITY.website}/blog` },
            { name: post.h1, url: fullUrl },
          ],
          headline: post.h1,
          description: post.metaDescription,
          url: fullUrl,
          datePublished: post.publishedAt,
          dateModified: post.updatedAt,
        })}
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
        className="mx-auto w-full max-w-4xl px-4 pt-12 pb-20 sm:px-6 md:pt-16 lg:px-8"
      >
        <Link
          href="/blog"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold tracking-wider text-[#505050] uppercase hover:text-[#131313] dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to all guides</span>
        </Link>

        <article className="mt-6">
          <header>
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#505050] dark:text-zinc-400">
              <span className="rounded-full border border-zinc-200 bg-[#f7f7f7] px-3 py-1 text-[11px] font-semibold tracking-wider text-[#262424] uppercase dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200">
                {post.category}
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                <time dateTime={post.publishedAt}>Published {post.publishedAt}</time>
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{post.readTimeMinutes} min read</span>
              </span>
            </div>

            <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-balance sm:text-5xl">
              {post.h1}
            </h1>
          </header>

          {/* Answer-first summary block for fast reader scanning and AEO extraction */}
          <div className="mt-8 rounded-3xl border border-blue-200 bg-blue-50/70 p-6 dark:border-blue-900/60 dark:bg-blue-950/30">
            <p className="text-[11px] font-semibold tracking-widest text-blue-700 uppercase dark:text-blue-300">
              Quick answer
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[#131313] sm:text-base dark:text-zinc-100">
              {post.quickAnswer}
            </p>
          </div>

          <div className="prose-measure mt-10 space-y-10">
            {post.sections.map((section) => (
              <section key={section.heading}>
                <h2 className="font-display text-2xl font-semibold tracking-tight text-[#131313] dark:text-zinc-50">
                  {section.heading}
                </h2>
                <div className="mt-3 space-y-4 text-sm leading-relaxed text-[#505050] sm:text-base dark:text-zinc-300">
                  {section.paragraphs.map((p, idx) => (
                    <p key={idx}>{p}</p>
                  ))}
                </div>
                {section.bullets && section.bullets.length > 0 && (
                  <ul className="mt-4 space-y-2 rounded-2xl border border-zinc-200 bg-[#f7f7f7] p-5 text-sm text-[#262424] dark:border-zinc-800 dark:bg-zinc-900/40 dark:text-zinc-200">
                    {section.bullets.map((bullet) => (
                      <li key={bullet} className="leading-relaxed">
                        • {bullet}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          {/* Author Bio linking to /about for E-E-A-T */}
          <aside className="mt-12 rounded-3xl border border-zinc-200 bg-[#f7f7f7] p-6 dark:border-zinc-800 dark:bg-zinc-900/40">
            <p className="text-[11px] font-semibold tracking-widest text-[#505050] uppercase dark:text-zinc-400">
              Written by
            </p>
            <p className="mt-1.5 text-base font-semibold text-[#131313] dark:text-zinc-50">
              <Link href="/about" className="hover:underline">
                {LEGAL_ENTITY.operatorName}
              </Link>
            </p>
            <p className="mt-1 text-sm leading-relaxed text-[#505050] dark:text-zinc-300">
              Founder and operator of ShipSprint ({LEGAL_ENTITY.tradingName},{" "}
              {LEGAL_ENTITY.country}), a no-code app landing page builder for
              indie iOS and Android developers.
            </p>
          </aside>
        </article>

        {/* CTA & Related Guides */}
        <section className="mt-12 rounded-3xl bg-[#131313] p-8 text-white">
          <h2 className="font-display text-2xl font-semibold tracking-tight">
            Launch your app landing page in minutes
          </h2>
          <p className="mt-2 max-w-[54ch] text-sm leading-relaxed text-zinc-300">
            Start free on a shipsprint.site subdomain with App Store and Google
            Play links, phone previews, plus hosted legal pages.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/signup"
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full bg-white px-6 py-2.5 text-xs font-semibold tracking-wider text-[#131313] uppercase transition-colors hover:bg-zinc-100"
            >
              <span>Create your page free</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href="/examples"
              className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full border border-white/25 px-5 py-2.5 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:bg-white/10"
            >
              <span>See flagship layout</span>
            </Link>
          </div>
        </section>

        <section className="mt-10 border-t border-zinc-200 pt-8 dark:border-zinc-800">
          <h2 className="text-sm font-semibold tracking-wider text-[#505050] uppercase dark:text-zinc-400">
            Related guides and tools
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {post.relatedLinks.map((link) => (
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
