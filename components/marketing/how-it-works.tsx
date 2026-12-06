"use client";

import { useState, useRef, type KeyboardEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Globe,
  Layers,
  Mail,
  Rocket,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { ShipSprintLogo } from "@/components/brand/logo";

type StepId = 0 | 1 | 2;

interface StepDefinition {
  id: StepId;
  number: string;
  shortLabel: string;
  title: string;
  description: string;
  stageTag: string;
  icon: typeof Layers;
}

const STEPS: StepDefinition[] = [
  {
    id: 0,
    number: "01",
    shortLabel: "1. Create",
    title: "Create your page",
    description:
      "Enter your app name and claim your subdomain. Your flagship ShipSprint page is generated immediately.",
    stageTag: "01 / Setup",
    icon: Layers,
  },
  {
    id: 1,
    number: "02",
    shortLabel: "2. Style",
    title: "Make it yours",
    description:
      "Update your hero copy, toggle store links, and preview sections directly on the ShipSprint layout.",
    stageTag: "02 / Editor",
    icon: SlidersHorizontal,
  },
  {
    id: 2,
    number: "03",
    shortLabel: "3. Publish",
    title: "Publish & share",
    description:
      "Go live on your subdomain or custom domain with automatic TLS from day one.",
    stageTag: "03 / Live",
    icon: Rocket,
  },
];

function toSubdomainSlug(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 28);
  return cleaned || "yourapp";
}

export function HowItWorksSection() {
  const [activeStep, setActiveStep] = useState<StepId>(0);
  const [appName, setAppName] = useState("FocusFlow");
  const [tagline, setTagline] = useState(
    "Track daily focus blocks and build habits without distraction."
  );
  const [showAppStore, setShowAppStore] = useState(true);
  const [showPlayStore, setShowPlayStore] = useState(true);
  const [showTestFlight, setShowTestFlight] = useState(false);
  const [showEmailCapture, setShowEmailCapture] = useState(false);
  const [copied, setCopied] = useState(false);

  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const slug = toSubdomainSlug(appName);
  const liveHost = `${slug}.shipsprint.site`;
  const liveUrl = `https://${liveHost}`;
  const displayAppName = appName.trim() || "Your App";
  const displayTagline =
    tagline.trim() ||
    "Launch your mobile app page with device previews and direct store links.";
  const currentStep = STEPS[activeStep] ?? STEPS[0]!;

  const selectStep = (next: StepId) => {
    setActiveStep(next);
    setCopied(false);
  };

  const handleTabKeyDown = (
    e: KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    let targetIndex: number | null = null;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      targetIndex = (index + 1) % STEPS.length;
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      targetIndex = (index - 1 + STEPS.length) % STEPS.length;
    } else if (e.key === "Home") {
      targetIndex = 0;
    } else if (e.key === "End") {
      targetIndex = STEPS.length - 1;
    }

    if (targetIndex !== null) {
      const targetStep = STEPS[targetIndex];
      if (!targetStep) return;
      e.preventDefault();
      selectStep(targetStep.id);
      tabRefs.current[targetIndex]?.focus({ preventScroll: true });
    }
  };

  const handleCopyUrl = async () => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(liveUrl);
      }
    } catch {
      // Clipboard API may be unavailable in restricted contexts; inline feedback confirms interaction.
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  };

  const enabledStores = [
    showAppStore ? "App Store" : null,
    showPlayStore ? "Google Play" : null,
    showTestFlight ? "TestFlight" : null,
  ].filter(Boolean) as string[];

  const storeSummary =
    enabledStores.length > 0 ? enabledStores.join(" · ") : "None selected";

  return (
    <section
      id="how"
      className="scroll-mt-24 border-y border-zinc-200 bg-[#f7f7f7] dark:border-zinc-800 dark:bg-zinc-900/30"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 md:py-24 lg:px-8">
        {/* Section Head — single-column stack (Hallmark gate 54) */}
        <div className="block max-w-2xl">
          <p className="inline-flex rounded-full border border-zinc-200 bg-white px-3 py-1 text-[11px] font-semibold tracking-widest whitespace-nowrap text-[#505050] uppercase dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
            How it works
          </p>
          <h2 className="section__title mt-4 font-display text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            Live in 3 simple steps.
          </h2>
          <p className="mt-4 max-w-[58ch] text-sm leading-relaxed text-[#505050] sm:text-base dark:text-zinc-300">
            ShipSprint gives every app the same conversion-focused layout. You
            customize the hero, screenshots, store links, colors and sections;
            the structure is tuned for app launches.
          </p>
        </div>

        {/* Asymmetric 5/7 Interactive Workbench */}
        <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:mt-10 lg:grid-cols-12 lg:gap-8">
          {/* Unified Responsive Step Rail */}
          <div
            role="tablist"
            aria-label="How ShipSprint works"
            className="grid grid-cols-3 gap-1.5 rounded-2xl border border-zinc-200 bg-white p-1.5 lg:col-span-5 lg:flex lg:flex-col lg:gap-2.5 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 dark:border-zinc-800 dark:bg-zinc-950 lg:dark:bg-transparent"
          >
            {STEPS.map((step, index) => {
              const isActive = activeStep === step.id;
              const isCompleted = activeStep > step.id;
              const Icon = step.icon;
              return (
                <button
                  key={step.id}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`how-tab-${step.id}`}
                  aria-selected={isActive}
                  aria-controls="how-stage-panel"
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => selectStep(step.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, index)}
                  className={`group flex min-h-[44px] w-full min-w-0 items-center justify-center rounded-xl px-2 text-center transition-[background-color,border-color,color,box-shadow] duration-150 lg:items-start lg:justify-start lg:gap-4 lg:rounded-3xl lg:border lg:p-5 lg:text-left ${
                    isActive
                      ? "bg-[#131313] text-white lg:border-zinc-200 lg:bg-white lg:text-[#131313] lg:shadow-[0_8px_24px_-12px_rgb(0,0,0,0.12)] dark:bg-zinc-100 dark:text-zinc-950 lg:dark:border-zinc-800 lg:dark:bg-zinc-950 lg:dark:text-zinc-100"
                      : "text-[#505050] hover:bg-zinc-100 hover:text-[#131313] lg:border-transparent lg:bg-transparent lg:hover:border-zinc-200/80 lg:hover:bg-white/60 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100 lg:dark:hover:border-zinc-800/80 lg:dark:hover:bg-zinc-950/50"
                  }`}
                >
                  {/* Mobile single-line label */}
                  <span className="text-xs font-semibold whitespace-nowrap lg:hidden">
                    {step.shortLabel}
                  </span>

                  {/* Desktop step row */}
                  <span
                    className={`hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-semibold tabular-nums transition-[background-color,color] duration-150 lg:flex ${
                      isActive
                        ? "bg-blue-600 text-white"
                        : isCompleted
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                          : "border border-zinc-200 bg-white text-[#505050] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400"
                    }`}
                    aria-hidden="true"
                  >
                    {isCompleted ? (
                      <Check className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      step.number
                    )}
                  </span>

                  <div className="hidden min-w-0 flex-1 lg:block">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-base font-semibold tracking-tight text-[#131313] dark:text-zinc-100">
                        {step.title}
                      </span>
                      <Icon
                        className={`h-4 w-4 shrink-0 transition-colors duration-150 ${
                          isActive
                            ? "text-blue-600 dark:text-blue-400"
                            : "text-zinc-400 dark:text-zinc-600"
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                    <p
                      className={`mt-1.5 text-sm leading-relaxed ${
                        isActive
                          ? "text-[#505050] dark:text-zinc-300"
                          : "text-[#505050]/85 dark:text-zinc-400"
                      }`}
                    >
                      {step.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Live Stage Panel */}
          <div
            id="how-stage-panel"
            role="tabpanel"
            aria-labelledby={`how-tab-${activeStep}`}
            className="min-w-0 rounded-3xl border border-zinc-200 bg-white p-5 shadow-[0_12px_32px_-16px_rgb(0,0,0,0.08)] sm:p-6 lg:col-span-7 dark:border-zinc-800 dark:bg-zinc-950"
          >
            {/* Stage Header Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-3.5 dark:border-zinc-800">
              <div className="flex min-w-0 items-center gap-2.5">
                <ShipSprintLogo variant="icon" size="sm" />
                <span className="font-mono text-xs font-medium text-[#505050] dark:text-zinc-400">
                  {currentStep.stageTag}
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f7f7f7] px-3 py-1 font-mono text-[11px] font-medium whitespace-nowrap text-[#262424] tabular-nums dark:bg-zinc-900 dark:text-zinc-300">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    activeStep === 2 ? "bg-emerald-600" : "bg-blue-600"
                  }`}
                  aria-hidden="true"
                />
                <span className="max-w-[18ch] truncate sm:max-w-none">
                  {liveHost}
                </span>
              </span>
            </div>

            {/* Mobile Step Context */}
            <div className="mt-4 border-b border-zinc-100 pb-3.5 lg:hidden dark:border-zinc-800">
              <h3 className="text-lg font-semibold tracking-tight text-[#131313] dark:text-zinc-100">
                {currentStep.title}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-[#505050] dark:text-zinc-300">
                {currentStep.description}
              </p>
            </div>

            {/* Stage Body */}
            <div className="mt-5 min-h-[280px]">
              {/* STEP 1: Create your page (App Name + Subdomain -> Single Flagship ShipSprint Page Preview) */}
              {activeStep === 0 && (
                <div className="space-y-5">
                  <div>
                    <label
                      htmlFor="how-app-name"
                      className="block text-xs font-semibold tracking-wider text-[#262424] uppercase dark:text-zinc-300"
                    >
                      Your app name
                    </label>
                    <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
                      <input
                        id="how-app-name"
                        type="text"
                        value={appName}
                        onChange={(e) => setAppName(e.target.value)}
                        maxLength={32}
                        placeholder="FocusFlow"
                        aria-describedby="how-app-slug-hint"
                        className="h-11 min-h-[44px] w-full min-w-0 flex-1 rounded-xl border border-zinc-200 bg-[#f7f7f7] px-3.5 text-sm font-medium text-[#131313] placeholder:text-zinc-400 transition-[background-color,border-color] duration-150 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800/80"
                      />
                      <button
                        type="button"
                        onClick={() => selectStep(1)}
                        className="inline-flex h-11 min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#131313] px-4 text-xs font-semibold whitespace-nowrap text-white transition-[background-color,transform] duration-150 hover:bg-black active:translate-y-px dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
                      >
                        <span>Continue</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <p
                      id="how-app-slug-hint"
                      className="mt-1.5 min-h-[1lh] font-mono text-xs text-[#505050] dark:text-zinc-400"
                    >
                      Subdomain:{" "}
                      <span className="font-medium text-blue-600 dark:text-blue-400">
                        {liveHost}
                      </span>
                    </p>
                  </div>

                  {/* Authentic ShipSprint Flagship Page Preview */}
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold tracking-wider text-[#262424] uppercase dark:text-zinc-300">
                        Your generated ShipSprint page
                      </p>
                      <span className="text-[11px] font-medium text-[#505050] dark:text-zinc-400">
                        Flagship layout
                      </span>
                    </div>

                    <div
                      className="mt-2.5 overflow-hidden rounded-2xl p-5 text-white sm:p-6"
                      style={{
                        background:
                          "radial-gradient(ellipse at 82% 20%, rgba(56, 189, 248, 0.35) 0%, transparent 50%), linear-gradient(135deg, #2488eb 0%, #1772e0 50%, #0d5bbd 100%)",
                      }}
                    >
                      <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
                        <div className="min-w-0 sm:col-span-7">
                          <span className="inline-flex rounded-full border border-white/30 bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-widest uppercase">
                            iOS &amp; Android
                          </span>
                          <h3 className="mt-3 truncate font-display text-2xl font-semibold tracking-tight sm:text-3xl">
                            {displayAppName}
                          </h3>
                          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-white/90">
                            {displayTagline}
                          </p>
                          <div className="mt-4 flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center rounded-full bg-white px-3 py-1 text-[11px] font-semibold whitespace-nowrap text-[#131313]">
                              Download app
                            </span>
                            <span className="inline-flex items-center rounded-full border border-white/25 bg-black/20 px-3 py-1 text-[11px] font-semibold whitespace-nowrap text-white">
                              Features
                            </span>
                          </div>
                        </div>

                        <div
                          className="hidden items-center justify-end sm:col-span-5 sm:flex"
                          aria-hidden="true"
                        >
                          <div className="relative h-36 w-28">
                            <Image
                              src="/shipsprint-phone-mockup.png"
                              alt=""
                              width={458}
                              height={950}
                              className="h-full w-auto rotate-[-4deg] object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.35)]"
                              loading="lazy"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#505050] dark:text-zinc-400">
                      <span>Included sections:</span>
                      <span className="font-medium text-[#131313] dark:text-zinc-200">
                        Hero
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[#131313] dark:text-zinc-200">
                        Impacts Bento
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[#131313] dark:text-zinc-200">
                        Features
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[#131313] dark:text-zinc-200">
                        Store Links
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: Make it yours (Real ShipSprint Editor Controls + Flagship Hero Preview) */}
              {activeStep === 1 && (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-12">
                  {/* Left Controls */}
                  <div className="space-y-4 sm:col-span-5">
                    <div>
                      <label
                        htmlFor="how-hero-tagline"
                        className="block text-xs font-semibold tracking-wider text-[#262424] uppercase dark:text-zinc-300"
                      >
                        Short description
                      </label>
                      <input
                        id="how-hero-tagline"
                        type="text"
                        value={tagline}
                        onChange={(e) => setTagline(e.target.value)}
                        maxLength={90}
                        placeholder="Describe your app in one line"
                        className="mt-2 h-11 min-h-[44px] w-full rounded-xl border border-zinc-200 bg-[#f7f7f7] px-3 text-xs font-medium text-[#131313] placeholder:text-zinc-400 transition-[background-color,border-color] duration-150 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800/80"
                      />
                    </div>

                    <div>
                      <p className="text-xs font-semibold tracking-wider text-[#262424] uppercase dark:text-zinc-300">
                        Store links &amp; capture
                      </p>
                      <div className="mt-2 space-y-1.5">
                        <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-xl bg-[#f7f7f7] px-3.5 py-2 text-xs font-medium text-[#131313] transition-colors duration-150 hover:bg-zinc-100 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800">
                          <span>App Store</span>
                          <input
                            type="checkbox"
                            checked={showAppStore}
                            onChange={(e) => setShowAppStore(e.target.checked)}
                            className="h-4 w-4 rounded accent-blue-600"
                          />
                        </label>
                        <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-xl bg-[#f7f7f7] px-3.5 py-2 text-xs font-medium text-[#131313] transition-colors duration-150 hover:bg-zinc-100 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800">
                          <span>Google Play</span>
                          <input
                            type="checkbox"
                            checked={showPlayStore}
                            onChange={(e) => setShowPlayStore(e.target.checked)}
                            className="h-4 w-4 rounded accent-blue-600"
                          />
                        </label>
                        <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-xl bg-[#f7f7f7] px-3.5 py-2 text-xs font-medium text-[#131313] transition-colors duration-150 hover:bg-zinc-100 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800">
                          <span>TestFlight beta</span>
                          <input
                            type="checkbox"
                            checked={showTestFlight}
                            onChange={(e) =>
                              setShowTestFlight(e.target.checked)
                            }
                            className="h-4 w-4 rounded accent-blue-600"
                          />
                        </label>
                        <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-xl bg-[#f7f7f7] px-3.5 py-2 text-xs font-medium text-[#131313] transition-colors duration-150 hover:bg-zinc-100 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800">
                          <span>Email waitlist form</span>
                          <input
                            type="checkbox"
                            checked={showEmailCapture}
                            onChange={(e) =>
                              setShowEmailCapture(e.target.checked)
                            }
                            className="h-4 w-4 rounded accent-blue-600"
                          />
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Right Live Flagship Preview */}
                  <div
                    className="flex min-w-0 flex-col justify-between rounded-2xl p-5 text-white sm:col-span-7"
                    style={{
                      background:
                        "radial-gradient(ellipse at 82% 20%, rgba(56, 189, 248, 0.35) 0%, transparent 50%), linear-gradient(135deg, #2488eb 0%, #1772e0 50%, #0d5bbd 100%)",
                    }}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex rounded-full border border-white/30 bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase">
                          Live preview
                        </span>
                        <span className="truncate font-mono text-[11px] text-white/80">
                          {liveHost}
                        </span>
                      </div>

                      <h4 className="mt-4 truncate font-display text-2xl font-semibold tracking-tight">
                        {displayAppName}
                      </h4>
                      <p className="mt-2 text-xs leading-relaxed text-white/90">
                        {displayTagline}
                      </p>

                      {showEmailCapture && (
                        <div className="mt-4 flex items-center gap-2 rounded-full border border-white/25 bg-white/10 py-1 pr-1 pl-3">
                          <Mail
                            className="h-3.5 w-3.5 shrink-0 text-white/75"
                            aria-hidden="true"
                          />
                          <span className="min-w-0 flex-1 truncate text-[11px] text-white/75">
                            Enter your email for early access
                          </span>
                          <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold whitespace-nowrap text-[#131313]">
                            Join
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="mt-5 flex flex-wrap items-center gap-2">
                      {showAppStore && (
                        <span className="inline-flex items-center rounded-full bg-white px-3 py-1.5 text-[11px] font-semibold whitespace-nowrap text-[#131313]">
                          App Store
                        </span>
                      )}
                      {showPlayStore && (
                        <span className="inline-flex items-center rounded-full border border-white/25 bg-black/25 px-3 py-1.5 text-[11px] font-semibold whitespace-nowrap text-white">
                          Google Play
                        </span>
                      )}
                      {showTestFlight && (
                        <span className="inline-flex items-center rounded-full border border-white/25 bg-black/25 px-3 py-1.5 text-[11px] font-semibold whitespace-nowrap text-white">
                          TestFlight
                        </span>
                      )}
                      {enabledStores.length === 0 && !showEmailCapture && (
                        <span className="text-xs text-white/80">
                          Toggle a store link or waitlist on the left.
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: Publish & share */}
              {activeStep === 2 && (
                <div className="space-y-5">
                  <div className="flex flex-col justify-between gap-4 rounded-2xl bg-emerald-50/80 p-4 sm:flex-row sm:items-center dark:bg-emerald-950/35">
                    <div className="flex min-w-0 items-center gap-3">
                      <CheckCircle2
                        className="h-6 w-6 shrink-0 text-emerald-600 dark:text-emerald-400"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#131313] dark:text-zinc-100">
                          {displayAppName} is ready to publish
                        </p>
                        <p className="text-xs text-[#505050] dark:text-zinc-400">
                          Served over HTTPS with automatic edge TLS.
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap text-emerald-700 dark:bg-zinc-950 dark:text-emerald-300">
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>TLS active</span>
                    </span>
                  </div>

                  {/* Live URL + Working Copy Button */}
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <div className="flex h-11 min-h-[44px] min-w-0 flex-1 items-center gap-2.5 rounded-xl bg-[#f7f7f7] px-3.5 dark:bg-zinc-900">
                      <Globe
                        className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400"
                        aria-hidden="true"
                      />
                      <span className="truncate font-mono text-xs font-medium text-[#131313] sm:text-sm dark:text-zinc-100">
                        {liveUrl}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyUrl}
                      className="inline-flex h-11 min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-4 text-xs font-semibold whitespace-nowrap text-[#131313] transition-[background-color,border-color,transform] duration-150 hover:bg-zinc-50 active:translate-y-px dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
                    >
                      {copied ? (
                        <>
                          <Check
                            className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                            aria-hidden="true"
                          />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Copy link</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Configuration Summary */}
                  <dl className="divide-y divide-zinc-100 border-t border-zinc-100 dark:divide-zinc-800 dark:border-zinc-800">
                    <div className="flex items-center justify-between gap-4 py-3 text-xs">
                      <dt className="text-[#505050] dark:text-zinc-400">
                        Page structure
                      </dt>
                      <dd className="font-medium text-[#131313] dark:text-zinc-200">
                        ShipSprint flagship
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 py-3 text-xs">
                      <dt className="text-[#505050] dark:text-zinc-400">
                        Store links
                      </dt>
                      <dd className="font-medium text-[#131313] dark:text-zinc-200">
                        {storeSummary}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 py-3 text-xs">
                      <dt className="text-[#505050] dark:text-zinc-400">
                        Custom domain
                      </dt>
                      <dd className="font-mono font-medium text-blue-600 dark:text-blue-400">
                        CNAME + automatic SSL
                      </dd>
                    </div>
                  </dl>
                </div>
              )}
            </div>

            {/* Stage Footer Navigation */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                {activeStep > 0 ? (
                  <button
                    type="button"
                    onClick={() => selectStep((activeStep - 1) as StepId)}
                    className="inline-flex h-11 min-h-[44px] items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-4 text-xs font-semibold whitespace-nowrap text-[#131313] transition-[background-color,transform] duration-150 hover:bg-zinc-50 active:translate-y-px dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Previous</span>
                  </button>
                ) : (
                  <span className="text-xs text-[#505050] dark:text-zinc-400">
                    Try typing your app name above.
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {activeStep < 2 ? (
                  <button
                    type="button"
                    onClick={() => selectStep((activeStep + 1) as StepId)}
                    className="inline-flex h-11 min-h-[44px] items-center gap-1.5 rounded-full bg-blue-600 px-5 text-xs font-semibold whitespace-nowrap text-white transition-[background-color,transform] duration-150 hover:bg-blue-700 active:translate-y-px"
                  >
                    <span>
                      {activeStep === 0
                        ? "Next: Make it yours"
                        : "Next: Publish & share"}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : (
                  <Link
                    href={`/signup?app=${encodeURIComponent(displayAppName)}`}
                    data-ml-goal="how_it_works_cta"
                    className="inline-flex h-11 min-h-[44px] items-center gap-1.5 rounded-full bg-[#131313] px-5 text-xs font-semibold whitespace-nowrap text-white transition-[background-color,transform] duration-150 hover:bg-black active:translate-y-px dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
                  >
                    <span>Launch your page</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
