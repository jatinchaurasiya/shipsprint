import type { Metadata } from "next";
import Link from "next/link";
import { MarketingHeader } from "@/components/marketing/marketing-header";
import { SiteFooter } from "@/components/brand/site-footer";
import {
  JsonLdScript,
  buildSubpageEntityGraph,
} from "@/components/seo/json-ld";
import { PrivacyPolicyGeneratorTool } from "@/components/tools/privacy-policy-generator";
import { LEGAL_ENTITY } from "@/lib/legal-entity";
import { buildMarketingMetadata } from "@/lib/seo-metadata";

export const revalidate = 300;

export const metadata: Metadata = buildMarketingMetadata({
  title: "Free GDPR App Privacy Policy Generator + App Support URL",
  description:
    "Generate a GDPR-ready iOS and Android privacy policy for free, plus host your App Support URL and /privacy page for Apple and Google Play.",
  path: "/tools/privacy-policy-generator",
});

const STORE_REQUIREMENT_CARDS = [
  {
    label: "1 · GDPR-Ready Privacy Policy",
    body: "Generates Article 6 legal bases, EU/UK user rights, Google Play Data Safety alignment, and Apple Guideline 5.1.1(v) account-deletion text.",
  },
  {
    label: "2 · App Support URL & Marketing URL",
    body: "App Store Connect rejects builds without a live Support URL. Publish your app page on yourapp.shipsprint.site free forever for hosted /support, /privacy, and /terms routes.",
  },
];

const TOOL_FAQS = [
  {
    q: "Do Apple and Google require both a Privacy Policy URL and an App Support URL?",
    a: "Yes. Apple App Store Connect requires a public Privacy Policy URL and a working App Support URL before review (plus a Marketing URL if you want users to discover your app site). Google Play requires an active Privacy Policy URL alongside your Data Safety form.",
  },
  {
    q: "Is this privacy policy generator GDPR-ready?",
    a: "Yes. Keep the GDPR option enabled to include EEA and UK legal bases for processing, consent withdrawal notices, plus user rights to view, export, or delete personal data.",
  },
  {
    q: "What does Apple Guideline 5.1.1(v) require for account deletion?",
    a: "If your app lets users create an account, Apple requires both an in-app account deletion option and clear instructions in your privacy policy explaining how users can request permanent deletion of their personal data.",
  },
  {
    q: "Where can I host my App Support URL and Privacy Policy URL for free?",
    a: "You can export the generated Markdown file here for your own repo, or publish a ShipSprint app landing page free forever on yourapp.shipsprint.site with built-in /support, /privacy, and /terms URLs.",
  },
];

export default function PrivacyPolicyGeneratorPage() {
  return (
    <div className="min-h-screen bg-white font-sans text-[#131313] antialiased selection:bg-[#131313] selection:text-white dark:bg-zinc-950 dark:text-zinc-50 dark:selection:bg-zinc-50 dark:selection:text-zinc-950">
      <JsonLdScript
        data={buildSubpageEntityGraph([
          { name: "Home", url: `${LEGAL_ENTITY.website}/` },
          {
            name: "App Privacy Policy Generator",
            url: `${LEGAL_ENTITY.website}/tools/privacy-policy-generator`,
          },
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
        <div className="max-w-3xl">
          <p className="inline-flex rounded-full border border-zinc-200 bg-[#f7f7f7] px-3 py-1 text-[11px] font-semibold tracking-widest whitespace-nowrap text-[#505050] uppercase dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
            App Support URL + GDPR-Ready Privacy Policy
          </p>
          <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            Free App Privacy Policy Generator &amp; App Support URL
          </h1>
          <p className="mt-4 max-w-[64ch] text-base leading-relaxed text-[#505050] sm:text-lg dark:text-zinc-300">
            Generate a GDPR-ready privacy policy for Apple App Store Connect
            and Google Play Data Safety in seconds—zero signup required. Need a
            live <strong>App Support URL</strong>, <strong>Marketing URL</strong>,
            and hosted <strong>/privacy</strong> link too? ShipSprint hosts all
            three free on{" "}
            <code className="rounded bg-[#f7f7f7] px-1.5 py-0.5 text-sm font-medium text-[#131313] dark:bg-zinc-900 dark:text-zinc-100">
              yourapp.shipsprint.site
            </code>
            .
          </p>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {STORE_REQUIREMENT_CARDS.map((card) => (
              <div
                key={card.label}
                className="rounded-2xl border border-zinc-200 bg-[#f7f7f7] p-4 dark:border-zinc-800 dark:bg-zinc-900/40"
              >
                <p className="text-xs font-semibold text-[#131313] dark:text-zinc-100">
                  {card.label}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#505050] dark:text-zinc-300">
                  {card.body}
                </p>
              </div>
            ))}
          </div>
        </div>

        <PrivacyPolicyGeneratorTool />

        <section className="mt-16 border-t border-zinc-200 pt-12 dark:border-zinc-800">
          <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
            App Support URL, GDPR &amp; Play Data Safety FAQs
          </h2>
          <dl className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            {TOOL_FAQS.map((faq) => (
              <div
                key={faq.q}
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

          <p className="mt-8 text-xs text-[#505050] dark:text-zinc-400">
            Disclaimer: This generator provides a standard starting template for
            mobile app store submissions and is not legal advice. Review your
            disclosures with legal counsel if your app processes regulated health
            or financial records.{" "}
            <Link href="/faq" className="font-semibold text-blue-600 hover:underline dark:text-blue-400">
              Read more launch FAQs
            </Link>
            .
          </p>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
