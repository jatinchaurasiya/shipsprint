import Link from "next/link";
import { ShipSprintLogo } from "@/components/brand/logo";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import { CONTACT_MAILTO, LEGAL_ENTITY } from "@/lib/legal-entity";
import { JsonLdScript, buildSubpageEntityGraph } from "@/components/seo/json-ld";
import { buildMarketingMetadata } from "@/lib/seo-metadata";

export const metadata: Metadata = buildMarketingMetadata({
  title: "Privacy Policy — ShipSprint",
  description:
    "How we collect, use, transfer and retain personal data, our legal bases for processing and how to exercise your privacy rights.",
  path: "/privacy",
});

const linkClass = "text-blue-600 dark:text-blue-400 hover:underline";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100 selection:bg-zinc-900 selection:text-white dark:selection:bg-zinc-100 dark:selection:text-zinc-900 font-sans">
      <JsonLdScript
        data={buildSubpageEntityGraph([
          { name: "Home", url: `${LEGAL_ENTITY.website}/` },
          { name: "Privacy Policy", url: `${LEGAL_ENTITY.website}/privacy` },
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
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs font-medium text-emerald-600 dark:text-emerald-400 mb-4">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Privacy-First Architecture</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50">
            Privacy Policy
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Effective date: {LEGAL_ENTITY.effectiveDate} · Last updated:{" "}
            {LEGAL_ENTITY.lastUpdated}
          </p>
        </div>

        <div className="prose prose-zinc dark:prose-invert article-body space-y-8 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              1. Who is responsible for your data
            </h2>
            <p>
              ShipSprint is operated by <strong>{LEGAL_ENTITY.operatorName}</strong>,{" "}
              {LEGAL_ENTITY.entityDescription}, based in{" "}
              {LEGAL_ENTITY.country}. For the purposes of the EU/UK General Data
              Protection Regulation and similar laws, that is the{" "}
              <strong>data controller</strong> for this website, your account,
              and our marketing.
            </p>
            <p>
              Privacy and data-protection contact:{" "}
              <a href={CONTACT_MAILTO.privacy} className={linkClass}>
                {LEGAL_ENTITY.privacyEmail}
              </a>
              . Payment processing is provided independently by our merchant of
              record, <strong>{LEGAL_ENTITY.merchantOfRecord}</strong>, which is
              its own controller for payment and tax data.
            </p>
            <p>
              For personal data collected on a <em>customer&apos;s</em> landing
              page (for example subscriber emails or page analytics), the owner
              of that site is the controller and ShipSprint acts as a{" "}
              <strong>processor</strong> on their behalf.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              2. What we collect
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Account data:</strong> your email address, authentication
                tokens (email magic link/password via Supabase Auth or Google
                OAuth), your plan, and the customer/subscription identifiers
                issued by Dodo Payments.
              </li>
              <li>
                <strong>Content you create:</strong> landing-page titles, copy,
                uploaded screenshots and icons, custom domain names, and
                subscriber email addresses submitted through forms on your site.
              </li>
              <li>
                <strong>Billing data:</strong> handled by Dodo Payments. We never
                receive or store raw card numbers.
              </li>
              <li>
                <strong>Customer-site analytics:</strong> event type, page path,
                referrer, device class, and a one-way SHA-256 hash of an IP
                snippet combined with a daily rotating salt. The raw IP address
                is never stored. No cookies are set on customer sites.
              </li>
              <li>
                <strong>Marketing analytics (only after consent):</strong> on
                shipsprint.site, Google Tag Manager and Minilytics measure how
                visitors use the marketing pages.
              </li>
              <li>
                <strong>Technical data:</strong> request logs (IP address,
                user-agent, timestamps) kept for security and troubleshooting.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              3. Legal bases for processing
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Contract (Art. 6(1)(b)):</strong> creating your account,
                hosting your pages, provisioning domains, and billing.
              </li>
              <li>
                <strong>Legitimate interests (Art. 6(1)(f)):</strong> security,
                abuse prevention, service reliability, and aggregate,
                non-identifying product analytics.
              </li>
              <li>
                <strong>Consent (Art. 6(1)(a)):</strong> marketing analytics on
                shipsprint.site. Consent is requested by our banner and can be
                withdrawn at any time.
              </li>
              <li>
                <strong>Legal obligation (Art. 6(1)(c)):</strong> keeping records
                required by tax, accounting, and lawful-request rules.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              4. Cookies and analytics
            </h2>
            <p>
              ShipSprint uses two entirely separate analytics systems:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Customer landing-page analytics (cookieless):</strong>{" "}
                the analytics we provide to <em>your</em> visitors set no cookies
                and no persistent device identifiers. Daily unique visitors are
                estimated from a one-way hash with a daily salt; the original IP
                is never stored.
              </li>
              <li>
                <strong>Our own marketing site (consent-gated):</strong> on
                shipsprint.site we use Google Tag Manager (Google) and
                Minilytics (a Cloudflare Worker). These are{" "}
                <strong>disabled by default</strong> and load only after you
                click &ldquo;Accept&rdquo;. Once accepted, Google Tag Manager and
                any Google Analytics tags it loads may set cookies. They never
                load on the dashboard, the login/sign-up pages, or any customer
                site. Minilytics is cookieless and receives no email address or
                name.
              </li>
            </ul>
            <p>
              The consent cookie (<code>shipsprint_consent</code>) stores only
              your accept/reject choice, never personal data, and expires after
              180 days. You can change your choice at any time by clearing that
              cookie in your browser. The only other essential cookies are those
              required to keep you signed in.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              5. Sharing, sub-processors, and international transfers
            </h2>
            <p>
              We do not sell personal data. We share it only with providers that
              deliver the service:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Supabase:</strong> encrypted PostgreSQL database and
                authentication, protected by Row Level Security.
              </li>
              <li>
                <strong>Cloudflare:</strong> object storage for uploaded assets
                (R2), DNS, and network services.
              </li>
              <li>
                <strong>AWS (Amazon Web Services):</strong> application hosting
                and compute.
              </li>
              <li>
                <strong>Dodo Payments:</strong> merchant of record for recurring
                billing and tax compliance.
              </li>
              <li>
                <strong>Google (Google Tag Manager):</strong> consent-gated
                marketing analytics on shipsprint.site only.
              </li>
              <li>
                <strong>Minilytics (Cloudflare Worker):</strong> consent-gated,
                cookieless marketing analytics on shipsprint.site only.
              </li>
            </ul>
            <p>
              Several of these providers process data in the United States. Where
              personal data is transferred outside your country, we rely on
              appropriate safeguards, such as standard contractual clauses
              and, where a provider is certified, the applicable adequacy
              mechanism (for example the EU-US Data Privacy Framework). You can
              request more information about these safeguards from{" "}
              <a href={CONTACT_MAILTO.privacy} className={linkClass}>
                {LEGAL_ENTITY.privacyEmail}
              </a>
              .
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              6. How long we keep data
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Account data:</strong> while your account is active, and
                for up to 30 days after a verified deletion request.
              </li>
              <li>
                <strong>Site content and uploaded files:</strong> until you
                delete the page or site; stored objects are deleted with them.
              </li>
              <li>
                <strong>Subscriber emails:</strong> until the site owner deletes
                them or the site is deleted.
              </li>
              <li>
                <strong>Raw analytics events:</strong> pruned automatically after
                90 days. Daily aggregate counters contain no identifiers and
                may be kept longer.
              </li>
              <li>
                <strong>Checkout intents:</strong> abandoned sessions expire
                after 7 days.
              </li>
              <li>
                <strong>Consent cookie:</strong> 180 days.
              </li>
              <li>
                <strong>Billing and tax records:</strong> kept by Dodo Payments
                for the periods required by tax law; ShipSprint keeps plan and
                subscription status while your account exists.
              </li>
              <li>
                <strong>Technical logs and backups:</strong> rotated and
                short-lived, kept only for security and recovery purposes.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              7. Your rights
            </h2>
            <p>
              Depending on where you live, you have the right to access,
              correct, export, or erase your personal data, to restrict or
              object to processing, and to withdraw consent at any time. Under
              the GDPR you also have the right to lodge a complaint with a
              supervisory authority, in particular in the EU/EEA member state
              where you live, work, or where the alleged infringement occurred;
              in India you can contact the Data Protection Board of India, and
              in the UK the Information Commissioner&apos;s Office. California
              residents can exercise their CCPA/CPRA rights; we do not sell or
              share personal data for cross-context advertising on customer
              sites.
            </p>
            <p>
              To exercise any right, email{" "}
              <a href={CONTACT_MAILTO.privacy} className={linkClass}>
                {LEGAL_ENTITY.privacyEmail}
              </a>
              . We respond within the time required by law (normally 30 days)
              and may need to verify your identity first.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              8. Children
            </h2>
            <p>
              ShipSprint is a developer tool and is not directed to children
              under 16. We do not knowingly collect personal data from children.
              If you believe a child has provided data, contact us and we will
              delete it.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              9. Security and data breaches
            </h2>
            <p>
              We protect data with TLS in transit, encryption at rest at our
              providers, Row Level Security, least-privilege database access,
              hashed analytics, and restricted operational access. No system is
              perfectly secure. If a breach is likely to result in a risk to
              your rights, we notify the relevant authority within 72 hours
              where required and inform affected users without undue delay.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              10. Changes to this policy
            </h2>
            <p>
              We may update this Privacy Policy from time to time. Material
              changes are announced on this page and, where appropriate, by
              email before they take effect. The date at the top of this page
              always shows the current version.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              11. Contact
            </h2>
            <p>
              Questions about this policy or your data:{" "}
              <a href={CONTACT_MAILTO.privacy} className={linkClass}>
                {LEGAL_ENTITY.privacyEmail}
              </a>
              . Product support:{" "}
              <a href={CONTACT_MAILTO.support} className={linkClass}>
                {LEGAL_ENTITY.supportEmail}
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
          <Link href="/imprint" className="hover:underline">
            Imprint
          </Link>
        </div>
      </footer>
    </div>
  );
}
