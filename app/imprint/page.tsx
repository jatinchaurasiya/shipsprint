import Link from "next/link";
import { ShipSprintLogo } from "@/components/brand/logo";
import { ArrowLeft, Building2 } from "lucide-react";
import type { Metadata } from "next";
import { CONTACT_MAILTO, LEGAL_ENTITY } from "@/lib/legal-entity";
import { JsonLdScript, buildSubpageEntityGraph } from "@/components/seo/json-ld";
import { buildMarketingMetadata } from "@/lib/seo-metadata";

export const metadata: Metadata = buildMarketingMetadata({
  title: "Imprint / Legal Notice — ShipSprint",
  description:
    "Legal provider details: sole proprietor identity, India country notice, support and legal contact emails, and copyright notice procedure.",
  path: "/imprint",
});

const linkClass =
  "text-blue-600 dark:text-blue-400 hover:underline";

export default function ImprintPage() {
  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100 selection:bg-zinc-900 selection:text-white dark:selection:bg-zinc-100 dark:selection:text-zinc-900 font-sans">
      <JsonLdScript
        data={buildSubpageEntityGraph([
          { name: "Home", url: `${LEGAL_ENTITY.website}/` },
          { name: "Imprint / Legal Notice", url: `${LEGAL_ENTITY.website}/imprint` },
        ])}
      />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[500] focus:rounded-full focus:bg-zinc-900 focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-zinc-200/60 dark:border-zinc-800/60 bg-white/70 dark:bg-zinc-950/70 backdrop-blur-xl">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <ShipSprintLogo href="/" size="sm" />

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main id="main" className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="mb-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-xs font-medium text-blue-600 dark:text-blue-400 mb-4">
            <Building2 className="w-3.5 h-3.5" />
            <span>Legal Identification</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50">
            Imprint / Legal Notice
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Information about the provider of this service, last updated{" "}
            {LEGAL_ENTITY.lastUpdated}.
          </p>
        </div>

        <div className="prose prose-zinc dark:prose-invert article-body space-y-8 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              Service Provider
            </h2>
            <p className="leading-relaxed">
              <strong>{LEGAL_ENTITY.operatorName}</strong>
              <br />
              {LEGAL_ENTITY.entityDescription}
              <br />
              Country: {LEGAL_ENTITY.postalAddress}
              <br />
              Website:{" "}
              <a href={LEGAL_ENTITY.website} className={linkClass}>
                {LEGAL_ENTITY.website}
              </a>
            </p>
            <p>
              Responsible for the content of this website:{" "}
              <strong>{LEGAL_ENTITY.operatorName}</strong>.
            </p>
            <p>
              <strong>Company / VAT number:</strong> none. The operator is not a
              registered company and does not hold a VAT or GST registration
              number.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              Contact Information
            </h2>
            <p className="leading-relaxed">
              General support:{" "}
              <a href={CONTACT_MAILTO.support} className={linkClass}>
                {LEGAL_ENTITY.supportEmail}
              </a>
              <br />
              Legal, privacy &amp; copyright:{" "}
              <a href={CONTACT_MAILTO.legal} className={linkClass}>
                {LEGAL_ENTITY.legalEmail}
              </a>
            </p>
            <p>
              Written notices, including copyright and privacy requests, can be
              sent to the legal email address above. A full postal address is
              not yet published; it will be added here when one is registered
              for publication.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              Merchant of Record
            </h2>
            <p>
              Order processing, invoicing, billing, and tax collection for paid
              subscriptions on ShipSprint are conducted by our merchant of
              record, <strong>{LEGAL_ENTITY.merchantOfRecord}</strong>. Payment
              card details are handled by the merchant of record and are never
              received or stored by ShipSprint.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              Consumer Dispute Resolution
            </h2>
            <p>
              The European Online Dispute Resolution (ODR) platform was
              discontinued on 20 July 2025. EU consumers can find the list of
              national consumer dispute-resolution bodies at{" "}
              <a
                href="https://consumer-redress.ec.europa.eu/dispute-resolution-bodies"
                target="_blank"
                rel="noopener noreferrer"
                className={linkClass}
              >
                consumer-redress.ec.europa.eu/dispute-resolution-bodies
              </a>
              . We are neither obligated nor willing to participate in dispute
              resolution proceedings before a consumer arbitration board. This
              does not affect your statutory consumer rights.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              Copyright and DMCA Notice
            </h2>
            <p>
              ShipSprint hosts landing pages that its users create. If you
              believe content hosted on a ShipSprint subdomain or custom domain
              infringes your copyright, send a written notice to our designated
              agent at{" "}
              <a href={CONTACT_MAILTO.dmca} className={linkClass}>
                {LEGAL_ENTITY.dmcaAgentEmail}
              </a>
              . The notice must include the elements set out in section 7 of our{" "}
              <Link href="/terms#copyright" className={linkClass}>
                Terms of Service
              </Link>
              , which also explains counter-notification and our repeat-infringer
              policy.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              Notice on User Content
            </h2>
            <p>
              Individual landing pages hosted under customer subdomains or
              custom domains are created by our users. As a hosting service
              provider, ShipSprint is not responsible for third-party user
              content until we receive notice of infringement. If you believe
              any content hosted on ShipSprint infringes your legal rights,
              please contact our legal team at{" "}
              <a href={CONTACT_MAILTO.legal} className={linkClass}>
                {LEGAL_ENTITY.legalEmail}
              </a>
              .
            </p>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-200/80 dark:border-zinc-800/80 py-8 px-4 sm:px-6 max-w-4xl mx-auto text-xs text-zinc-600 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          &copy; {new Date().getFullYear()} {LEGAL_ENTITY.tradingName}. All
          rights reserved.
        </div>
        <div className="flex gap-4">
          <Link href="/terms" className="hover:underline">
            Terms of Service
          </Link>
          <Link href="/privacy" className="hover:underline">
            Privacy Policy
          </Link>
        </div>
      </footer>
    </div>
  );
}
