"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, Copy, Download, ArrowRight } from "lucide-react";
import { generatePrivacyPolicy } from "@/lib/legal-pages";

export function PrivacyPolicyGeneratorTool() {
  const [appName, setAppName] = useState("FocusFlow");
  const [contactEmail, setContactEmail] = useState("support@focusflow.app");
  const [supportUrl, setSupportUrl] = useState("");
  const [platform, setPlatform] = useState<"both" | "ios" | "android">("both");
  const [collectAccount, setCollectAccount] = useState(true);
  const [collectAnalytics, setCollectAnalytics] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);
  const [mediaAccess, setMediaAccess] = useState(false);
  const [inAppPurchases, setInAppPurchases] = useState(true);
  const [gdprCompliant, setGdprCompliant] = useState(true);
  const [copied, setCopied] = useState(false);

  const policyMarkdown = useMemo(
    () =>
      generatePrivacyPolicy(
        appName.trim() || "YourApp",
        contactEmail.trim() || "support@example.com",
        {
          platform,
          collectAccount,
          collectAnalytics,
          pushNotifications,
          mediaAccess,
          inAppPurchases,
          gdprCompliant,
          supportUrl,
        }
      ),
    [
      appName,
      contactEmail,
      supportUrl,
      platform,
      collectAccount,
      collectAnalytics,
      pushNotifications,
      mediaAccess,
      inAppPurchases,
      gdprCompliant,
    ]
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(policyMarkdown);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may be blocked in restricted frames.
    }
  };

  const handleDownload = () => {
    const slug = (appName.trim() || "app")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const blob = new Blob([policyMarkdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug || "app"}-privacy-policy.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggles = [
    {
      id: "gdpr-compliant",
      label: "GDPR & UK GDPR privacy rights section (legal bases, access & erasure)",
      checked: gdprCompliant,
      set: setGdprCompliant,
    },
    {
      id: "collect-account",
      label: "Account login / email signup (includes Guideline 5.1.1(v) deletion notice)",
      checked: collectAccount,
      set: setCollectAccount,
    },
    {
      id: "collect-analytics",
      label: "Crash logs and anonymized usage diagnostics",
      checked: collectAnalytics,
      set: setCollectAnalytics,
    },
    {
      id: "push-notifications",
      label: "Push notifications and device tokens",
      checked: pushNotifications,
      set: setPushNotifications,
    },
    {
      id: "media-access",
      label: "Camera roll, photos, or local file storage access",
      checked: mediaAccess,
      set: setMediaAccess,
    },
    {
      id: "iap",
      label: "In-App Purchases or App Store / Play subscriptions",
      checked: inAppPurchases,
      set: setInAppPurchases,
    },
  ];

  return (
    <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Controls */}
      <div className="rounded-3xl border border-zinc-200 bg-[#f7f7f7] p-6 sm:p-8 lg:col-span-5 dark:border-zinc-800 dark:bg-zinc-900/40">
        <h2 className="font-display text-xl font-semibold tracking-tight">
          1. Configure your app disclosures
        </h2>

        <div className="mt-6 space-y-4">
          <div>
            <label htmlFor="pp-app-name" className="block text-xs font-semibold text-[#262424] dark:text-zinc-200">
              App name
            </label>
            <input
              id="pp-app-name"
              type="text"
              value={appName}
              onChange={(e) => setAppName(e.target.value)}
              placeholder="e.g. FocusFlow"
              className="mt-1.5 h-11 w-full rounded-xl border border-zinc-200 bg-white px-3.5 text-sm text-[#131313] focus:border-blue-600 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>

          <div>
            <label htmlFor="pp-contact-email" className="block text-xs font-semibold text-[#262424] dark:text-zinc-200">
              Support / privacy contact email
            </label>
            <input
              id="pp-contact-email"
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="support@yourapp.com"
              className="mt-1.5 h-11 w-full rounded-xl border border-zinc-200 bg-white px-3.5 text-sm text-[#131313] focus:border-blue-600 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>

          <div>
            <label htmlFor="pp-support-url" className="block text-xs font-semibold text-[#262424] dark:text-zinc-200">
              App Support URL <span className="font-normal text-[#505050] dark:text-zinc-400">(optional — e.g. for App Store Connect)</span>
            </label>
            <input
              id="pp-support-url"
              type="url"
              value={supportUrl}
              onChange={(e) => setSupportUrl(e.target.value)}
              placeholder="https://yourapp.shipsprint.site/support"
              className="mt-1.5 h-11 w-full rounded-xl border border-zinc-200 bg-white px-3.5 text-sm text-[#131313] focus:border-blue-600 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#262424] dark:text-zinc-200">
              Target store
            </span>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {[
                { id: "both" as const, label: "iOS + Android" },
                { id: "ios" as const, label: "iOS only" },
                { id: "android" as const, label: "Android only" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPlatform(opt.id)}
                  className={
                    platform === opt.id
                      ? "min-h-[44px] rounded-xl bg-[#131313] px-3 text-xs font-semibold text-white dark:bg-zinc-50 dark:text-zinc-950"
                      : "min-h-[44px] rounded-xl border border-zinc-200 bg-white px-3 text-xs font-medium text-[#505050] hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300"
                  }
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <fieldset className="space-y-2.5 pt-2">
            <legend className="text-xs font-semibold text-[#262424] dark:text-zinc-200">
              Permissions &amp; data collected
            </legend>
            {toggles.map((item) => (
              <label
                key={item.id}
                htmlFor={item.id}
                className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-xs text-[#262424] dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200"
              >
                <input
                  id={item.id}
                  type="checkbox"
                  checked={item.checked}
                  onChange={(e) => item.set(e.target.checked)}
                  className="h-4 w-4 shrink-0 rounded border-zinc-300 text-blue-600 focus:ring-blue-600"
                />
                <span>{item.label}</span>
              </label>
            ))}
          </fieldset>
        </div>
      </div>

      {/* Live Output */}
      <div className="flex flex-col rounded-3xl border border-zinc-200 bg-white p-6 sm:p-8 lg:col-span-7 dark:border-zinc-800 dark:bg-zinc-950">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4 dark:border-zinc-800">
          <h2 className="font-display text-xl font-semibold tracking-tight">
            2. Generated privacy policy (Markdown)
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-zinc-300 px-4 py-2 text-xs font-semibold text-[#131313] transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-900"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy Markdown</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-zinc-300 px-4 py-2 text-xs font-semibold text-[#131313] transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-900"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download .md</span>
            </button>
          </div>
        </div>

        <pre className="mt-4 max-h-[480px] flex-1 overflow-y-auto whitespace-pre-wrap rounded-2xl bg-[#f7f7f7] p-5 font-mono text-xs leading-relaxed text-[#262424] dark:bg-zinc-900 dark:text-zinc-200">
          {policyMarkdown}
        </pre>

        <div className="mt-6 flex flex-col justify-between gap-4 rounded-2xl bg-[#131313] p-5 text-white sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold">Need a live App Support URL &amp; /privacy page today?</p>
            <p className="mt-1 text-xs text-zinc-300">
              Publish free forever on yourapp.shipsprint.site and get your App
              Support URL (/support), Marketing URL (/), and GDPR Privacy Policy
              (/privacy) hosted together for Apple and Google Play.
            </p>
          </div>
          <Link
            href="/signup"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-5 py-2 text-xs font-semibold text-[#131313] transition-colors hover:bg-zinc-100"
          >
            <span>Get free hosted URLs</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
