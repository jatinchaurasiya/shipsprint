import Link from "next/link";
import { ShipSprintLogo } from "@/components/brand/logo";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import { CONTACT_MAILTO, LEGAL_ENTITY } from "@/lib/legal-entity";
import { JsonLdScript, buildSubpageEntityGraph } from "@/components/seo/json-ld";
import { buildMarketingMetadata } from "@/lib/seo-metadata";

export const metadata: Metadata = buildMarketingMetadata({
  title: "Terms of Service — ShipSprint",
  description:
    "The rules for using our landing-page platform: billing, content rules, copyright complaints, suspension appeals and governing law.",
  path: "/terms",
});

const linkClass = "text-blue-600 dark:text-blue-400 hover:underline";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100 selection:bg-zinc-900 selection:text-white dark:selection:bg-zinc-100 dark:selection:text-zinc-900 font-sans">
      <JsonLdScript
        data={buildSubpageEntityGraph([
          { name: "Home", url: `${LEGAL_ENTITY.website}/` },
          { name: "Terms of Service", url: `${LEGAL_ENTITY.website}/terms` },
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
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50">
            Terms of Service
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Effective date: {LEGAL_ENTITY.effectiveDate} · Last updated:{" "}
            {LEGAL_ENTITY.lastUpdated}
          </p>
        </div>

        <div className="prose prose-zinc dark:prose-invert article-body space-y-8 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              1. Acceptance of terms
            </h2>
            <p>
              By accessing or using the ShipSprint website, platform, and
              services (the &ldquo;Service&rdquo;), operated at{" "}
              <strong>shipsprint.site</strong>, you agree to be bound by these
              Terms of Service (&ldquo;Terms&rdquo;) and our{" "}
              <Link href="/privacy" className={linkClass}>
                Privacy Policy
              </Link>
              . If you do not agree, do not use the Service.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              2. Service description
            </h2>
            <p>
              ShipSprint provides indie developers and teams with landing-page
              generation, hosting, custom domain management, and cookieless,
              privacy-first analytics for mobile applications, web apps, and
              digital products.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              3. Accounts and security
            </h2>
            <p>
              You must provide accurate registration information and be at
              least 16 years old. You are responsible for keeping your
              credentials confidential and for all activity under your account.
              Notify us immediately of unauthorized use.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              4. Plans, billing, and subscriptions
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Free tier:</strong> includes 1 active published landing
                page on a shipsprint.site subdomain.
              </li>
              <li>
                <strong>Paid subscriptions:</strong> billed in advance on a
                recurring monthly or yearly basis through our merchant of
                record, {LEGAL_ENTITY.merchantOfRecord}, which handles payment,
                invoicing, and tax.
              </li>
              <li>
                <strong>Cancellations:</strong> you may cancel at any time in
                your billing settings or the customer portal. Cancellation takes
                effect at the end of the current billing cycle; the plan remains
                usable until then.
              </li>
              <li>
                <strong>Refunds:</strong> payments are non-refundable except
                where required by applicable consumer law or explicitly approved
                by support.
              </li>
              <li>
                <strong>Price changes:</strong> we give reasonable advance notice
                before a renewal at a new price.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              5. Content ownership and licence
            </h2>
            <p>
              You retain ownership of the content, images, trademarks, and text
              you upload or publish through ShipSprint (&ldquo;User
              Content&rdquo;). You grant ShipSprint a worldwide, non-exclusive,
              royalty-free licence to host, store, reproduce, and display your
              User Content solely to operate the Service for you. That licence
              ends when you delete the content, except for copies kept in
              backups for a short period or as required by law.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              6. Acceptable use
            </h2>
            <p>You agree not to publish or distribute content that:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                Violates any applicable local, state, national, or international
                law.
              </li>
              <li>
                Contains malware, phishing, deceptive impersonation, or malicious
                scripts.
              </li>
              <li>
                Infringes any third party&apos;s intellectual property or
                privacy rights.
              </li>
              <li>
                Distributes spam, sexual content involving minors, or hate
                speech.
              </li>
            </ul>
          </section>

          <section className="space-y-3" id="copyright">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              7. Copyright complaints (DMCA)
            </h2>
            <p>
              We respect copyright. If you believe content hosted on a
              ShipSprint subdomain or custom domain infringes your copyright,
              send a written notice to our designated agent:{" "}
              <a href={CONTACT_MAILTO.dmca} className={linkClass}>
                {LEGAL_ENTITY.dmcaAgentEmail}
              </a>
              .
            </p>
            <p>
              <strong>A takedown notice must include:</strong>
            </p>
            <ol className="list-decimal pl-5 space-y-1.5">
              <li>
                a physical or electronic signature of the copyright owner or a
                person authorized to act for them;
              </li>
              <li>
                identification of the copyrighted work claimed to have been
                infringed (or a representative list);
              </li>
              <li>
                identification of the material claimed to be infringing, with
                enough detail for us to locate it (the full URL);
              </li>
              <li>
                your address, telephone number, and email address;
              </li>
              <li>
                a statement that you have a good-faith belief the use is not
                authorized by the copyright owner, its agent, or the law; and
              </li>
              <li>
                a statement, under penalty of perjury, that the information is
                accurate and that you are the owner or authorized to act on the
                owner&apos;s behalf.
              </li>
            </ol>
            <p>
              <strong>Counter-notification.</strong> If your content was removed
              and you believe it was a mistake or misidentification, you may send
              a counter-notice to the same address including: your signature;
              identification of the removed material and where it appeared; a
              statement under penalty of perjury that you have a good-faith
              belief it was removed by mistake or misidentification; and your
              name, address, telephone number, consent to the jurisdiction of
              the courts of {LEGAL_ENTITY.governingCountry} (or, if outside, a
              judicial district where you reside), and consent to accept service
              from the person who filed the notice. Unless the original
              complainant starts a court action within the period allowed by
              law, we may restore the material after 10 to 14 business days.
            </p>
            <p>
              <strong>Repeat infringers.</strong> We terminate, in appropriate
              circumstances, the accounts of users who repeatedly infringe
              copyright. Repeated valid notices against an account lead to
              suspension and then termination.
            </p>
            <p>
              Please note that knowingly submitting a materially false notice or
              counter-notice may expose you to liability for damages.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              8. Custom domains and TLS certificates
            </h2>
            <p>
              ShipSprint provisions automated TLS certificates for authorized
              subdomains and custom domains. You are responsible for valid DNS
              records pointing to ShipSprint. We are not liable for downtime
              caused by registrar or DNS misconfiguration outside our control.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              9. Suspension, termination, and appeals
            </h2>
            <p>
              We may suspend or remove content that violates these Terms or the
              law. Except for urgent cases, we give notice stating the reason
              before or when we act. You may appeal by emailing{" "}
              <a href={CONTACT_MAILTO.legal} className={linkClass}>
                {LEGAL_ENTITY.legalEmail}
              </a>{" "}
              within 10 business days. We review appeals within 10 business days
              and restore content or accounts where the action was mistaken. We
              may act immediately without prior notice where content is illegal,
              malicious, or creates a security risk; in that case we provide the
              reason and the appeal route afterwards. You may stop using the
              Service at any time; data is handled as described in the Privacy
              Policy.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              10. Disclaimer of warranties
            </h2>
            <p>
              THE SERVICE IS PROVIDED ON AN &ldquo;AS IS&rdquo; AND &ldquo;AS
              AVAILABLE&rdquo; BASIS WITHOUT WARRANTIES OF ANY KIND, WHETHER
              EXPRESS OR IMPLIED, INCLUDING MERCHANTABILITY, FITNESS FOR A
              PARTICULAR PURPOSE, OR NON-INFRINGEMENT. Nothing in these Terms
              excludes warranties or rights that cannot be excluded by law,
              including statutory consumer guarantees.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              11. Limitation of liability
            </h2>
            <p>
              TO THE MAXIMUM EXTENT PERMITTED BY LAW, SHIPSPRINT IS NOT LIABLE
              FOR INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE
              DAMAGES, OR LOSS OF PROFITS, DATA, OR USE, ARISING FROM YOUR USE OF
              THE SERVICE. OUR TOTAL LIABILITY FOR ANY CLAIM IS LIMITED TO THE
              AMOUNT YOU PAID FOR THE SERVICE IN THE 12 MONTHS BEFORE THE CLAIM.
              These limits do not apply to fraud, wilful misconduct, death or
              personal injury, or any liability that cannot be limited by law,
              and they do not limit the statutory rights of consumers.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              12. Indemnity
            </h2>
            <p>
              You agree to indemnify ShipSprint against claims, damages, and
              reasonable legal costs arising from your User Content or your
              breach of these Terms or of another person&apos;s rights, except to
              the extent the claim results from our own negligence or
              misconduct. This does not apply to consumers claiming under
              mandatory consumer law.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              13. Governing law and jurisdiction
            </h2>
            <p>
              These Terms are governed by the laws of{" "}
              <strong>{LEGAL_ENTITY.governingCountry}</strong>, and the courts of{" "}
              {LEGAL_ENTITY.governingCountry} have jurisdiction, except where
              mandatory consumer law gives you the right to bring a claim in
              your country of residence. Nothing in this section deprives
              consumers in the EU/EEA, the UK, or elsewhere of the protection of
              their local consumer law or of their right to seek consumer
              redress through the bodies listed in our{" "}
              <Link href="/imprint" className={linkClass}>
                Imprint
              </Link>
              .
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              14. Changes to these Terms
            </h2>
            <p>
              We may update these Terms from time to time. Material changes are
              announced on this page before they take effect. Continued use
              after the effective date constitutes acceptance.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              15. Entire agreement
            </h2>
            <p>
              These Terms and the Privacy Policy are the entire agreement
              between you and ShipSprint regarding the Service and replace any
              prior agreement or understanding on that subject.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              16. Severability
            </h2>
            <p>
              If any provision of these Terms is held invalid or unenforceable,
              that provision is limited to the minimum extent necessary and the
              remaining provisions stay in full force.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              17. No waiver
            </h2>
            <p>
              Our failure to enforce any provision is not a waiver of the right
              to enforce it later.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              18. Contact
            </h2>
            <p>
              Questions about these Terms:{" "}
              <a href={CONTACT_MAILTO.support} className={linkClass}>
                {LEGAL_ENTITY.supportEmail}
              </a>{" "}
              or{" "}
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
          <Link href="/privacy" className="hover:underline">
            Privacy Policy
          </Link>
          <Link href="/imprint" className="hover:underline">
            Imprint
          </Link>
        </div>
      </footer>
    </div>
  );
}
