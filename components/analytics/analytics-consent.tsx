"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import {
  CONSENT_COOKIE,
  CONSENT_MAX_AGE_SECONDS,
  isMarketingHost,
  isMarketingPath,
  parseConsent,
  shouldTrackAnalytics,
  type ConsentChoice,
} from "@/lib/consent";

/**
 * GTM + Minilytics, scoped and consent-gated (H4).
 *
 * Replaces the previous always-on scripts in app/layout.tsx, which loaded on
 * EVERY page — marketing, dashboard, auth, and every customer site — and fired
 * before any consent. This component:
 *
 *   1. loads nothing until the visitor opts in (consent cookie = granted),
 *   2. loads only on the marketing host + marketing path (never the dashboard,
 *      auth pages, or a customer site, which share the same Next.js app), and
 *   3. shows a consent banner on the marketing surface until a choice is made.
 *
 * The decision logic is pure and unit-tested in lib/consent.ts; this file only
 * wires it to the DOM.
 */

const GTM_ID = "GTM-MKWD5RW6";
const MINILYTICS_SRC =
  "https://minilytics.chaursiajatin7.workers.dev/js/script.js";
const MINILYTICS_WEBSITE_ID = "6e473l2o2d3t123p";

function readCookie(): string {
  return typeof document === "undefined" ? "" : document.cookie;
}

// Hydration-safe "is this the client?" without setState-in-effect: the server
// snapshot is always false, and the client snapshot is always true, so the
// first client render matches the server (no analytics markup) and flips once.
const subscribeNoop = () => () => {};
const getMounted = () => true;
const getServerMounted = () => false;

/**
 * Browser-only state, read once. During prerender `window`/`document` are
 * undefined, so this returns the fail-closed default (no host, no cookie):
 * no tracking and no banner until hydration on the client.
 */
function readBrowserState(): { hostname: string | null; cookie: string } {
  if (typeof window === "undefined") return { hostname: null, cookie: "" };
  return { hostname: window.location.hostname, cookie: readCookie() };
}

function writeConsent(choice: ConsentChoice) {
  // SameSite=Lax so the cookie is sent on top-level navigations but not
  // cross-site; Secure is added by the browser on HTTPS. No PII is stored —
  // only the choice itself.
  document.cookie = `${CONSENT_COOKIE}=${choice}; path=/; max-age=${CONSENT_MAX_AGE_SECONDS}; SameSite=Lax`;
}

export function AnalyticsConsent({ nonce }: { nonce?: string }) {
  const pathname = usePathname();
  // `mounted` is false during SSR/prerender and true after hydration, without a
  // setState-in-effect and without a hydration mismatch (the server and the
  // first client render both produce no analytics markup). Browser-only values
  // are read lazily; during prerender `window` is undefined, so this returns the
  // fail-closed default (no host, no cookie).
  const mounted = useSyncExternalStore(subscribeNoop, getMounted, getServerMounted);
  const [browser] = useState(readBrowserState);
  // The consent choice is the one value that changes after mount (the visitor
  // clicks Accept/Reject), so it gets its own state seeded from the cookie.
  const [cookie, setCookie] = useState(browser.cookie);

  const rootDomain =
    process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? process.env.ROOT_DOMAIN ?? null;
  const marketingHost = isMarketingHost(browser.hostname, rootDomain);
  const marketingPath = isMarketingPath(pathname);
  const onMarketingSurface = mounted && marketingHost && marketingPath;

  const consent = parseConsent(cookie);
  const track =
    mounted &&
    shouldTrackAnalytics({
      hostname: browser.hostname,
      pathname,
      rootDomain,
      cookie,
    });

  // Initialize GTM dataLayer directly in client JS rather than injecting an
  // inline <Script> body, keeping strict nonce CSP free of inline script text.
  useEffect(() => {
    if (!track) return;
    const win = window as Window & {
      dataLayer?: unknown[];
      gtag?: (...args: unknown[]) => void;
    };
    win.dataLayer = win.dataLayer || [];
    if (!win.gtag) {
      win.gtag = function gtag() {
        // eslint-disable-next-line prefer-rest-params
        win.dataLayer!.push(arguments);
      };
    }
    win.gtag("js", new Date());
  }, [track]);

  // The banner is shown only on the marketing surface, after initial paint idle,
  // and only until a choice is recorded. It never appears on the dashboard,
  // auth pages, or customer sites.
  const [bannerReady, setBannerReady] = useState(false);

  useEffect(() => {
    if (!onMarketingSurface || consent !== null) return;
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === "function") {
      const id = win.requestIdleCallback(() => setBannerReady(true), {
        timeout: 1200,
      });
      return () => {
        if (typeof win.cancelIdleCallback === "function") {
          win.cancelIdleCallback(id);
        }
      };
    }
    const timer = setTimeout(() => setBannerReady(true), 800);
    return () => clearTimeout(timer);
  }, [onMarketingSurface, consent]);

  const showBanner = onMarketingSurface && consent === null && bannerReady;

  const choose = (choice: ConsentChoice) => {
    writeConsent(choice);
    setCookie(readCookie());
  };

  return (
    <>
      {track && (
        <>
          {/* Google Tag Manager (noscript) — first child of body is only
              required for the always-on case; here it is consent-gated. */}
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
              height="0"
              width="0"
              style={{ display: "none", visibility: "hidden" }}
              title="Google Tag Manager"
            />
          </noscript>
          <Script
            data-website-id={MINILYTICS_WEBSITE_ID}
            src={MINILYTICS_SRC}
            strategy="afterInteractive"
            nonce={nonce}
          />
          <Script
            src={`https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`}
            strategy="afterInteractive"
            nonce={nonce}
          />
        </>
      )}

      {showBanner && (
        <div
          role="dialog"
          aria-label="Analytics consent"
          className="fixed inset-x-3 bottom-3 z-[400] mx-auto max-w-xl rounded-2xl border border-zinc-200 bg-white/95 px-3.5 py-2 shadow-[0_8px_24px_-8px_rgb(0,0,0,0.18)] sm:rounded-full sm:px-5 sm:py-2 sm:backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/95"
        >
          <div className="flex items-center justify-between gap-2.5">
            <p className="text-[11px] leading-snug text-[#505050] sm:text-xs dark:text-zinc-300">
              Analytics stay off unless accepted.{" "}
              <a
                href="/privacy"
                className="font-semibold text-[#131313] underline underline-offset-2 dark:text-zinc-100"
              >
                Privacy
              </a>
            </p>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => choose("denied")}
                className="min-h-[44px] rounded-full border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-medium text-[#262424] transition-colors hover:bg-zinc-50 sm:min-h-[36px] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                Reject
              </button>
              <button
                type="button"
                onClick={() => choose("granted")}
                className="min-h-[44px] rounded-full bg-[#131313] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-black sm:min-h-[36px] dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-white"
              >
                Accept
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}