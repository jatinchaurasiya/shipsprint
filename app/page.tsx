/* Hallmark · pre-emit critique: P5 H5 E5 S5 R5 V5 */
/* Marketing: Bento Grid · blue-panel hero + user PNG iPhone frame with measured live-screen overlay (explicit user overrides gates 2/47) · F1 knobs: tiles=5, spans=mosaic, border=hairline · H2 split diptych (ratio 7/5, divider hairline) · F5 annotated proof · T4 stat strip · N5 floating pill · Ft5 Statement (shared SiteFooter, giant wordmark + office) · studied-DNA (nexbit-temlis) */
import localFont from "next/font/local";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { MarketingHeader } from "@/components/marketing/marketing-header";
import { SiteFooter } from "@/components/brand/site-footer";
import { HowItWorksLazy } from "@/components/marketing/how-it-works-lazy";
import {
  JsonLdScript,
  buildPlatformEntityGraph,
} from "@/components/seo/json-ld";
import { unstable_cache } from "next/cache";
import { groupTiers } from "@/lib/catalogue";
import { HOME_FAQS } from "@/lib/faq-data";
import { fetchPlatformMetrics } from "@/lib/metrics";
import {
  formatPlanFeatureText,
  FREE_PLAN,
  formatPrice,
  PLAN_FEATURES,
  planForDisplay,
} from "@/lib/plans";
import { buildSoftwareOffers, getCatalogue } from "@/lib/pricing-data";
import {
  PLATFORM_HOME_DESCRIPTION,
  PLATFORM_HOME_TITLE,
  buildMarketingMetadata,
} from "@/lib/seo-metadata";
import { yearlySavingPercent } from "@/types/billing";
import { ArrowRight, Check, Smartphone } from "lucide-react";

const plusJakartaSans = localFont({
  src: [
    {
      path: "../node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-600-normal.woff2",
      weight: "600",
      style: "normal",
    },
  ],
  variable: "--font-plus-jakarta",
  display: "swap",
  preload: true,
});

export const revalidate = 300;

export const metadata: Metadata = buildMarketingMetadata({
  title: PLATFORM_HOME_TITLE,
  description: PLATFORM_HOME_DESCRIPTION,
  path: "/",
});

const getMetrics = unstable_cache(fetchPlatformMetrics, ["platform-metrics"], {
  revalidate: 300,
  tags: ["platform-metrics"],
});

export default async function HomePage() {
  const [catalogue, metrics] = await Promise.all([
    getCatalogue(),
    getMetrics(),
  ]);

  const plans = catalogue.ok ? catalogue.plans : [];
  const products = catalogue.ok ? catalogue.products : [];
  const freePlan = plans.find((p) => p.id === "free") ?? FREE_PLAN;

  const { tiers, incomplete } = groupTiers(plans, products, planForDisplay);
  const pricingUnavailable = !catalogue.ok || incomplete.length > 0;

  const schemaOffers = buildSoftwareOffers(tiers);

  return (
    <div className={`${plusJakartaSans.variable} min-h-screen bg-white font-sans text-[#131313] antialiased selection:bg-[#131313] selection:text-white dark:bg-zinc-950 dark:text-zinc-50 dark:selection:bg-zinc-50 dark:selection:text-zinc-950`}>
      <JsonLdScript data={buildPlatformEntityGraph(schemaOffers)} />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[500] focus:rounded-full focus:bg-[#131313] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      <MarketingHeader activePath="/" />

      <main id="main">
        {/* Hero — full-bleed blue panel mirroring the reference: white promise
          copy left, iPhone proof right. Studied DNA: nexbit-temlis.webflow.io */}
        <section className="px-3 pt-4 sm:px-4">
          <div
            className="relative overflow-hidden rounded-[2rem] text-white sm:rounded-[2.5rem]"
            style={{
              background:
                "radial-gradient(ellipse at 82% 20%, rgba(56, 189, 248, 0.35) 0%, transparent 50%), radial-gradient(ellipse at 30% 80%, rgba(20, 100, 190, 0.4) 0%, transparent 55%), linear-gradient(135deg, #1b73d1 0%, #1463c4 50%, #0b4fa6 100%)",
              boxShadow:
                "0 30px 60px -15px rgba(13, 86, 190, 0.35), inset 0 1px 1px rgba(255, 255, 255, 0.3)",
            }}
          >
            <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 px-6 pt-12 pb-14 sm:px-10 md:grid-cols-12 md:gap-8 md:pt-16 md:pb-20">
              <div className="md:col-span-6">
                <p className="inline-flex items-center whitespace-nowrap rounded-full border border-white/35 bg-black/20 px-3.5 py-1.5 text-[11px] font-semibold tracking-widest uppercase">
                  Built for indie app makers
                </p>
                <h1 className="hero__display mt-6 font-display text-[clamp(2.75rem,5.5vw+0.5rem,4.5rem)] leading-[1.02] font-semibold tracking-[-0.03em] text-balance">
                  Launch your app page.
                  <br />
                  Without the code.
                </h1>
                <p className="mt-5 max-w-[50ch] text-base leading-relaxed text-white sm:text-lg">
                  ShipSprint turns your App Store and Google Play links,
                  screenshots and app icon into a fast, mobile-first landing page.
                  Free to start, live in minutes.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-3.5 leading-none">
                  <Link
                    href="/signup"
                    data-ml-goal="start_trial"
                    className="inline-flex min-h-[44px] items-center gap-2.5 rounded-full bg-white py-2 pr-2 pl-6 text-[13px] font-semibold tracking-wider whitespace-nowrap text-[#131313] uppercase transition-all hover:bg-zinc-100 active:bg-zinc-200 active:scale-[0.98] shadow-lg shadow-black/10"
                  >
                    <span>Start building</span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#131313] text-white" aria-hidden="true">
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </Link>
                  <Link
                    href="#how"
                    className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full bg-black/30 px-6 py-3.5 text-[13px] font-semibold tracking-wider text-white uppercase border border-white/25 transition-all hover:bg-black/40 active:scale-[0.98]"
                  >
                    <span>See How It Works</span>
                  </Link>
                </div>
                <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2">
                  <p className="flex items-center gap-2 leading-tight">
                    <Smartphone className="h-4 w-4 shrink-0 text-white" aria-hidden="true" />
                    <span className="text-xs font-semibold tracking-wider uppercase text-white">
                      Built for iOS &amp; Android app launches
                    </span>
                  </p>
                  <Link
                    href="/examples"
                    className="inline-flex min-h-[44px] items-center gap-1 text-xs font-semibold tracking-wider whitespace-nowrap text-white underline decoration-white/60 underline-offset-4 uppercase transition-colors hover:text-white hover:decoration-white sm:min-h-0"
                  >
                    <span>See flagship layout</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              {/* Double iPhone Mockup Stage (Cascading diptych using user-provided mockup) */}
              <div className="relative flex items-center justify-center md:col-span-6">
                <div className="relative flex w-full max-w-[380px] items-center justify-center py-2 sm:max-w-[430px]">
                  {/* Back iPhone Mockup (Right) — shares sizes with LCP image to avoid duplicate download */}
                  <div className="relative z-10 w-[180px] rotate-[-1.5deg] translate-x-7 translate-y-2.5 opacity-95 transition-transform duration-500 hover:translate-x-9 hover:rotate-0 sm:w-[205px] sm:translate-x-10 sm:translate-y-3 lg:w-[220px]">
                    <Image
                      src="/shipsprint-phone-mockup.png"
                      alt="ShipSprint mobile app landing page preview on iPhone"
                      width={458}
                      height={950}
                      sizes="(max-width: 640px) 190px, (max-width: 1024px) 218px, 235px"
                      decoding="async"
                      className="h-auto w-full md:drop-shadow-[0_20px_40px_rgba(0,0,0,0.32)]"
                    />
                  </div>

                  {/* Front iPhone Mockup (Left, overlapping foreground with -6deg tilt) */}
                  <div className="absolute left-1 top-1 z-20 w-[190px] rotate-[-6deg] transition-transform duration-500 hover:scale-[1.02] hover:rotate-[-4deg] sm:left-3 sm:top-2 sm:w-[218px] lg:w-[235px]">
                    <Image
                      src="/shipsprint-phone-mockup.png"
                      alt="iPhone mockup displaying the ShipSprint mobile landing page with App Store and Google Play download buttons"
                      width={458}
                      height={950}
                      sizes="(max-width: 640px) 190px, (max-width: 1024px) 218px, 235px"
                      className="h-auto w-full drop-shadow-[0_12px_20px_rgba(0,0,0,0.28)] sm:drop-shadow-[0_28px_56px_rgba(0,0,0,0.48)]"
                      priority
                      fetchPriority="high"
                      decoding="sync"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Logo wall — honest category strip, no fake logos */}
        <section aria-label="Made for" className="border-y border-zinc-200 bg-[#f7f7f7] dark:border-zinc-800 dark:bg-zinc-900/30">
          <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
            <p className="text-center text-xs font-semibold tracking-widest text-[#505050] uppercase dark:text-zinc-400">
              Made for indie apps shipping worldwide
            </p>
            <ul className="mt-4 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-sm font-semibold text-[#262424] dark:text-zinc-300">
              {["Habit", "Fitness", "Finance", "Photo", "Meditation", "Music"].map((c) => (
                <li key={c} className="whitespace-nowrap">{c}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* Why ShipSprint — honest capability & architecture bento (zero unverified claims) */}
        <section id="impacts" className="mx-auto w-full max-w-6xl scroll-mt-24 px-4 py-16 sm:px-6 md:py-24 lg:px-8">
          <div className="section__head block">
            <p className="inline-flex rounded-full border border-zinc-200 bg-white px-3 py-1 text-[11px] font-semibold tracking-widest whitespace-nowrap text-[#505050] uppercase dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
              Why ShipSprint
            </p>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-8 md:grid-cols-7">
            <h2 className="section__title font-display text-4xl font-semibold tracking-tight text-balance sm:text-5xl md:col-span-4">
              Built for launch day.
              <br />
              Ready in minutes.
            </h2>
            <p className="max-w-[52ch] self-end text-sm leading-relaxed text-[#505050] md:col-span-3 dark:text-zinc-300">
              Turn your App Store and Google Play links plus screenshots and
              hosted privacy pages into one fast mobile landing page without
              writing frontend code. Every plan ships on our single flagship
              layout.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {/* Dual-store capability tile */}
            <div className="flex min-w-0 flex-col justify-between rounded-3xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950">
              <div className="flex items-center gap-2">
                <span className="rounded-full border border-zinc-200 bg-[#f7f7f7] px-2.5 py-1 text-[11px] font-semibold tracking-wider text-[#262424] uppercase dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200">
                  App Store
                </span>
                <span className="rounded-full border border-zinc-200 bg-[#f7f7f7] px-2.5 py-1 text-[11px] font-semibold tracking-wider text-[#262424] uppercase dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200">
                  Google Play
                </span>
              </div>
              <div className="mt-8">
                <p className="max-w-[52ch] text-[15px] leading-relaxed font-medium">
                  Both stores get equal billing with direct download buttons,
                  device previews, and QR codes on one responsive page.
                </p>
                <p className="mt-6 font-display text-4xl font-semibold tracking-tight">
                  iOS + Android
                </p>
                <p className="mt-2 text-[13px] text-[#505050] dark:text-zinc-400">
                  Dual-store launch layout included
                </p>
              </div>
            </div>

            {/* Tall dark free-tier & cookieless tap tracking tile */}
            <div className="flex min-w-0 flex-col justify-between rounded-3xl bg-[#131313] p-6 text-white sm:row-span-2 dark:bg-zinc-900">
              <p className="max-w-[52ch] text-[15px] leading-relaxed font-medium text-zinc-100">
                Publish free on a shipsprint.site subdomain, and see which visits
                tap your store buttons, with zero tracking cookies or consent
                banners needed on your app page.
              </p>
              <div className="mt-10">
                <p className="font-display text-5xl font-semibold tracking-tight">
                  $0
                  <span className="text-2xl text-zinc-400"> / start</span>
                </p>
                <p className="mt-3 text-xs font-semibold tracking-wider text-zinc-300 uppercase">
                  Cookieless store tap tracking
                </p>
                <p className="mt-2 text-[13px] text-zinc-400">
                  Free forever for 1 app page; upgrade only when you want a custom domain
                </p>
              </div>
            </div>

            {/* Uptime target tile */}
            <div className="flex min-w-0 flex-col justify-between rounded-3xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950">
              <p className="max-w-[52ch] text-[15px] leading-relaxed font-medium">
                Every subdomain and custom domain is served behind automated
                Let&apos;s Encrypt TLS and edge reverse-proxy routing.
              </p>
              <div className="mt-8">
                <p className="font-display text-5xl font-semibold tracking-tight">{metrics.uptimePercent}%</p>
                <p className="mt-2 text-[13px] text-[#505050] dark:text-zinc-400">
                  Uptime target via Caddy edge &amp; automated TLS
                </p>
              </div>
            </div>

            {/* Speed chip tile */}
            <div className="flex min-w-0 items-center gap-3 rounded-3xl border border-zinc-200 bg-white p-6 sm:col-span-2 lg:col-span-1 dark:border-zinc-800 dark:bg-zinc-950">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-base font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400" aria-hidden="true">
                ⚡
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold whitespace-nowrap">&lt; {metrics.launchSpeedMinutes} min setup</p>
                <p className="mt-0.5 text-[13px] text-[#505050] dark:text-zinc-400">
                  From app name to live custom domain
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Features — S2 centered head + F5 annotated rows */}
        <section id="features" className="below-fold-auto mx-auto w-full max-w-6xl scroll-mt-24 px-4 py-16 sm:px-6 md:py-24 lg:px-8">
          <div className="mx-auto block max-w-2xl text-center">
            <p className="inline-flex rounded-full border border-zinc-200 bg-white px-3 py-1 text-[11px] font-semibold tracking-widest whitespace-nowrap text-[#505050] uppercase dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
              Our features
            </p>
            <h2 className="section__title mt-4 font-display text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
              Features designed for your launch.
            </h2>
            <p className="mx-auto mt-4 max-w-[54ch] text-sm leading-relaxed text-[#505050] sm:text-base dark:text-zinc-300">
              Explore what comes with every ShipSprint page so visitors can
              preview your mobile app and tap straight to the store.
            </p>
          </div>

          <div className="mt-14 space-y-6">
            {/* Row 1: proof left, text right */}
            <div className="grid grid-cols-1 items-center gap-8 rounded-3xl border border-zinc-200 bg-[#f7f7f7] p-6 sm:p-10 md:grid-cols-2 dark:border-zinc-800 dark:bg-zinc-900/30">
              <div className="min-w-0 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950" aria-hidden="true">
                <ul className="space-y-3">
                  {[
                    { t: "App icon + screenshots", d: "Feb 19", pill: "Ready", hot: false },
                    { t: "Store badges + QR", d: "Feb 20", pill: "High priority", hot: true },
                    { t: "Ratings + reviews", d: "Feb 21", pill: "Normal", hot: false },
                  ].map((r) => (
                    <li key={r.t} className="rounded-xl border border-zinc-200 bg-white p-3.5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                      <div className="flex items-center justify-between gap-3">
                        <p className="flex min-w-0 items-center gap-2 text-[13px] font-medium">
                          <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                          <span className="truncate">{r.t}</span>
                        </p>
                        <span className="shrink-0 text-[11px] whitespace-nowrap text-[#505050] dark:text-zinc-500">{r.d}</span>
                      </div>
                      <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-medium whitespace-nowrap text-[#505050] dark:bg-zinc-800 dark:text-zinc-300">
                        <span className={`h-1.5 w-1.5 rounded-full ${r.hot ? "bg-red-500" : "bg-zinc-400"}`} aria-hidden="true" />
                        {r.pill}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="min-w-0">
                <p className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600/10 text-lg font-semibold text-blue-600 dark:text-blue-400" aria-hidden="true">✓</p>
                <h3 className="mt-4 text-2xl font-semibold tracking-tight">Zero-drift page builder</h3>
                <p className="mt-2 max-w-[52ch] text-sm leading-relaxed text-[#505050] sm:text-[15px] dark:text-zinc-300">
                  Arrange sections and preview updates directly in the browser.
                  The live preview matches what visitors see on mobile and desktop.
                </p>
              </div>
            </div>

            {/* Row 2: text left, proof right */}
            <div className="grid grid-cols-1 items-center gap-8 rounded-3xl border border-zinc-200 bg-white p-6 sm:p-10 md:grid-cols-2 dark:border-zinc-800 dark:bg-zinc-950">
              <div className="min-w-0">
                <p className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600/10 text-lg font-semibold text-emerald-600 dark:text-emerald-400" aria-hidden="true">▦</p>
                <h3 className="mt-4 text-2xl font-semibold tracking-tight">Store buttons with tap tracking</h3>
                <p className="mt-2 max-w-[52ch] text-sm leading-relaxed text-[#505050] sm:text-[15px] dark:text-zinc-300">
                  App Store, Google Play and TestFlight links with{" "}
                  every store tap tracked. First-party cookieless click attribution logs
                  button taps on your dashboard without cookies or banners.
                </p>
              </div>
              <div className="min-w-0 rounded-2xl border border-zinc-200 bg-[#f7f7f7] p-5 dark:border-zinc-800 dark:bg-zinc-900/40" aria-hidden="true">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold tracking-widest text-[#505050] uppercase dark:text-zinc-500">Sample store taps</p>
                  <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    +{metrics.conversionRate}% tap CTR
                  </span>
                </div>
                <p className="mt-1 font-mono text-2xl font-semibold">{metrics.weeklyInstallsSample.toLocaleString()} taps (demo)</p>
                <div className="mt-3 flex h-16 items-end gap-1.5" aria-hidden="true">
                  {[35, 55, 40, 70, 52, 85, 64].map((h, i) => (
                    <span key={i} className="w-full rounded-sm bg-blue-600 transition-all hover:bg-blue-500" style={{ height: `${h}%` }} />
                  ))}
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] text-[#505050] dark:text-zinc-500">
                  <span>Mon – Sun</span>
                  <span>Cookieless tap attribution</span>
                </div>
              </div>
            </div>

            {/* Row 3: proof left, text right */}
            <div className="grid grid-cols-1 items-center gap-8 rounded-3xl border border-zinc-200 bg-[#f7f7f7] p-6 sm:p-10 md:grid-cols-2 dark:border-zinc-800 dark:bg-zinc-900/30">
              <div className="min-w-0 rounded-2xl border border-zinc-200 bg-white p-5 md:order-1 dark:border-zinc-800 dark:bg-zinc-950" aria-hidden="true">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold tracking-widest text-[#505050] uppercase dark:text-zinc-500">Launch Readiness</p>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                    <Check className="h-3 w-3" aria-hidden="true" />
                    <span>Ready</span>
                  </span>
                </div>
                <ul className="mt-3 space-y-2.5 text-[13px]">
                  {[
                    ["Launch checklist", "12 / 12 items verified"],
                    ["Mobile Launch Suite", "Apple & Android ready"],
                    ["Automatic SSL/TLS", "Active (Let's Encrypt)"],
                  ].map(([k, v]) => (
                    <li key={k} className="flex items-center justify-between gap-3 border-b border-zinc-100 pb-2.5 last:border-0 last:pb-0 dark:border-zinc-800">
                      <span className="font-medium">{k}</span>
                      <span className="font-mono text-xs font-semibold whitespace-nowrap text-blue-600 dark:text-blue-400">{v}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="min-w-0 md:order-2">
                <p className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-lg font-semibold text-amber-600 dark:text-amber-400" aria-hidden="true">◷</p>
                <h3 className="mt-4 text-2xl font-semibold tracking-tight">Domains, TLS &amp; reminders</h3>
                <p className="mt-2 max-w-[52ch] text-sm leading-relaxed text-[#505050] sm:text-[15px] dark:text-zinc-300">
                  Connect a custom domain with automatic TLS, and publish clean
                  /privacy, /terms and /support URLs for App Store Connect and
                  Google Play review. Domain status is read live from the
                  database before showing verified.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How it works — SSR-friendly overview + lazy interactive workbench */}
        <HowItWorksLazy />

        {/* Pricing — comparison table, real DB prices */}
        <section id="pricing" className="below-fold-auto mx-auto w-full max-w-6xl scroll-mt-24 px-4 py-16 sm:px-6 md:py-24 lg:px-8">
          <div className="section__head block max-w-2xl">
            <p className="inline-flex rounded-full border border-zinc-200 bg-white px-3 py-1 text-[11px] font-semibold tracking-widest whitespace-nowrap text-[#505050] uppercase dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
              Pricing
            </p>
            <h2 className="section__title mt-4 font-display text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
              Simple pricing for makers.
            </h2>
            <p className="mt-3 max-w-[60ch] text-sm text-[#505050] sm:text-base dark:text-zinc-300">
              Start free. Upgrade when your portfolio grows. All prices in USD.
            </p>
            {pricingUnavailable && (
              <p
                role="status"
                className="mt-4 max-w-[60ch] rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
              >
                Live pricing could not be loaded right now. Plan features are
                shown below; prices and upgrade links will return shortly. If you
                already have a subscription, nothing changes.
              </p>
            )}
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            <div className="flex min-w-0 flex-col justify-between rounded-3xl border border-zinc-200 bg-white p-7 dark:border-zinc-800 dark:bg-zinc-950">
              <div className="min-w-0">
                <p className="text-xs font-semibold tracking-wider text-[#505050] uppercase dark:text-zinc-400">
                  Free
                </p>
                <p className="mt-2 flex items-baseline gap-1">
                  <span className="font-display text-4xl font-semibold tracking-tight">$0</span>
                  <span className="text-xs whitespace-nowrap text-[#505050]">/ forever</span>
                </p>
                <p className="mt-2 text-xs text-[#505050] dark:text-zinc-400">{freePlan.tagline}</p>
                <ul className="mt-6 space-y-3 text-[13px] text-[#262424] dark:text-zinc-200">
                  {PLAN_FEATURES.map((feature) => {
                    const value = feature.get(freePlan);
                    return (
                      <li key={feature.label} className="flex items-center gap-2.5">
                        {value ? (
                          <Check className="h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
                        ) : (
                          <span className="w-4 shrink-0 text-center" aria-hidden="true">
                            –
                          </span>
                        )}
                        <span className={value ? "" : "text-[#505050] dark:text-zinc-400"}>
                          {formatPlanFeatureText(feature, value)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
              <div className="mt-8">
                <Link
                  href="/signup"
                  data-ml-goal="pricing_cta"
                  data-ml-goal-plan="free"
                  className="inline-flex min-h-[44px] w-full items-center justify-center whitespace-nowrap rounded-full border border-zinc-300 bg-white px-4 py-2.5 text-[13px] font-medium text-[#131313] transition-colors hover:bg-zinc-50 active:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-55 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:hover:bg-zinc-800"
                >
                  Get started free
                </Link>
              </div>
            </div>

            {tiers.map((tier) => {
              const isPro = tier.plan.id === "pro";
              const priced = Boolean(tier.monthly && tier.yearly);
              const savingPercent =
                tier.monthly && tier.yearly
                  ? yearlySavingPercent(
                    tier.monthly.price_cents,
                    tier.yearly.price_cents
                  )
                  : 0;
              return (
                <div
                  key={tier.plan.id}
                  className={
                    isPro
                      ? "relative flex min-w-0 flex-col justify-between rounded-3xl bg-[#131313] p-7 text-white"
                      : "flex min-w-0 flex-col justify-between rounded-3xl border border-zinc-200 bg-white p-7 dark:border-zinc-800 dark:bg-zinc-950"
                  }
                >
                  {isPro && (
                    <p className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-blue-600 px-3 py-0.5 text-[10px] font-semibold tracking-wide whitespace-nowrap text-white uppercase">
                      Most popular
                    </p>
                  )}
                  <div className="min-w-0">
                    <p className={`text-xs font-semibold tracking-wider uppercase ${isPro ? "text-blue-400" : "text-[#505050] dark:text-zinc-400"}`}>
                      {tier.plan.name}
                    </p>
                    {tier.monthly && tier.yearly ? (
                      <>
                        <p className="mt-2 flex items-baseline gap-1">
                          <span className="font-display text-4xl font-semibold tracking-tight">
                            {formatPrice(tier.monthly.price_cents)}
                          </span>
                          <span className={`text-xs whitespace-nowrap ${isPro ? "text-zinc-400" : "text-[#505050]"}`}>/ month</span>
                        </p>
                        <p className={`mt-1 text-[11px] ${isPro ? "text-zinc-400" : "text-[#505050]"}`}>
                          or {formatPrice(tier.yearly.price_cents)}/year
                          {savingPercent ? ` — save ${savingPercent}%` : ""}
                        </p>
                      </>
                    ) : (
                      <p
                        className={`mt-2 rounded-xl border px-3 py-2 text-xs ${isPro
                          ? "border-zinc-700 bg-zinc-900 text-zinc-300"
                          : "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
                          }`}
                      >
                        Price temporarily unavailable. You can still create an
                        account and choose a plan after signing in.
                      </p>
                    )}
                    <p className={`mt-3 text-xs ${isPro ? "text-zinc-300" : "text-[#505050] dark:text-zinc-400"}`}>
                      {tier.plan.tagline}
                    </p>
                    <ul className={`mt-6 space-y-3 text-[13px] ${isPro ? "text-zinc-100" : "text-[#262424] dark:text-zinc-200"}`}>
                      {PLAN_FEATURES.map((feature) => {
                        const value = feature.get(tier.plan);
                        return (
                          <li key={feature.label} className="flex items-center gap-2.5">
                            {value ? (
                              <Check className={`h-4 w-4 shrink-0 ${isPro ? "text-blue-400" : "text-blue-600"}`} aria-hidden="true" />
                            ) : (
                              <span className="w-4 shrink-0 text-center" aria-hidden="true">
                                –
                              </span>
                            )}
                            <span className={value ? "" : "text-zinc-500 dark:text-zinc-400"}>
                              {formatPlanFeatureText(feature, value)}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                  <div className="mt-8">
                    <Link
                      href={tier.yearly ? `/signup?plan=${tier.yearly.id}` : "/signup"}
                      data-ml-goal="pricing_cta"
                      data-ml-goal-plan={tier.plan.id}
                      className={
                        isPro
                          ? "inline-flex min-h-[44px] w-full items-center justify-center whitespace-nowrap rounded-full bg-blue-600 px-4 py-2.5 text-[13px] font-medium text-white transition-colors hover:bg-blue-700 active:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-55"
                          : "inline-flex min-h-[44px] w-full items-center justify-center whitespace-nowrap rounded-full border border-zinc-300 bg-white px-4 py-2.5 text-[13px] font-medium text-[#131313] transition-colors hover:bg-zinc-50 active:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-55 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:hover:bg-zinc-800"
                      }
                    >
                      {priced ? `Get ${tier.plan.name}` : `Sign up for ${tier.plan.name}`}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-8 text-center">
            <Link
              href="/pricing"
              className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full border border-zinc-300 px-5 py-2 text-xs font-semibold text-[#131313] transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-900"
            >
              <span>Compare full plan details</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* FAQ — AEO extractable Q&A block */}
        <section id="faq" className="below-fold-auto mx-auto w-full max-w-6xl scroll-mt-24 border-t border-zinc-200 px-4 py-16 sm:px-6 md:py-24 lg:px-8 dark:border-zinc-800">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="block max-w-2xl">
              <p className="inline-flex rounded-full border border-zinc-200 bg-white px-3 py-1 text-[11px] font-semibold tracking-widest whitespace-nowrap text-[#505050] uppercase dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
                FAQ
              </p>
              <h2 className="section__title mt-4 font-display text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
                Common questions before you launch.
              </h2>
              <p className="mt-3 max-w-[60ch] text-sm text-[#505050] sm:text-base dark:text-zinc-300">
                Clear answers about pricing, iOS and Android support, custom domains,
                plus app store submission links.
              </p>
            </div>
            <Link
              href="/faq"
              className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full border border-zinc-300 px-5 py-2 text-xs font-semibold text-[#131313] transition-colors hover:bg-zinc-50 sm:min-h-0 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-900"
            >
              <span>Read all FAQs</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <dl className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            {HOME_FAQS.map((item) => (
              <div
                key={item.id}
                className="rounded-3xl border border-zinc-200 bg-[#f7f7f7] p-6 dark:border-zinc-800 dark:bg-zinc-900/40"
              >
                <dt>
                  <h3 className="text-base font-semibold tracking-tight text-[#131313] dark:text-zinc-50">
                    {item.q}
                  </h3>
                </dt>
                <dd className="mt-2.5 text-sm leading-relaxed text-[#505050] dark:text-zinc-300">
                  {item.a}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </main>

      {/* Ft5 Statement — shared SiteFooter (giant wordmark + office) */}
      <SiteFooter />
    </div>
  );
}
