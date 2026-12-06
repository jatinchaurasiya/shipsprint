"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";

function HowItWorksFallback() {
  return (
    <section
      id="how"
      className="below-fold-auto scroll-mt-24 border-y border-zinc-200 bg-[#f7f7f7] dark:border-zinc-800 dark:bg-zinc-900/30"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 md:py-24 lg:px-8">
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

        <ol className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3 lg:mt-10">
          {[
            {
              n: "01",
              t: "Create your page",
              d: "Enter your app name and claim a free yourapp.shipsprint.site subdomain. Your flagship ShipSprint landing page layout is generated right away with editable hero and feature blocks plus store download buttons ready on your page.",
            },
            {
              n: "02",
              t: "Make it yours",
              d: "Write your headline and feature rows, connect Apple App Store, Google Play or TestFlight download links, toggle pre-launch email waitlist capture, and preview both desktop and phone views live in your browser.",
            },
            {
              n: "03",
              t: "Publish & share",
              d: "Go live in one click on your subdomain or attach your own custom domain with automated Let's Encrypt HTTPS. Hosted /privacy, /terms plus /support pages stay mapped alongside your app page for store review.",
            },
          ].map((step) => (
            <li
              key={step.n}
              className="rounded-3xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950"
            >
              <p className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                {step.n}
              </p>
              <h3 className="mt-2 text-base font-semibold tracking-tight text-[#131313] dark:text-zinc-100">
                {step.t}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#505050] dark:text-zinc-400">
                {step.d}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const LazyInteractiveWorkbench = dynamic(
  () => import("./how-it-works").then((m) => m.HowItWorksSection),
  {
    ssr: false,
    loading: () => <HowItWorksFallback />,
  }
);

export function HowItWorksLazy() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [activated, setActivated] = useState(false);

  useEffect(() => {
    if (activated) return;

    const onHash = () => {
      if (window.location.hash === "#how") {
        setActivated(true);
      }
    };
    if (window.location.hash === "#how") {
      queueMicrotask(() => setActivated(true));
      return;
    }
    window.addEventListener("hashchange", onHash);

    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      const t = setTimeout(() => setActivated(true), 1800);
      return () => {
        window.removeEventListener("hashchange", onHash);
        clearTimeout(t);
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setActivated(true);
          observer.disconnect();
        }
      },
      { rootMargin: "420px 0px" }
    );
    observer.observe(el);

    return () => {
      window.removeEventListener("hashchange", onHash);
      observer.disconnect();
    };
  }, [activated]);

  return (
    <div ref={hostRef}>
      {activated ? <LazyInteractiveWorkbench /> : <HowItWorksFallback />}
    </div>
  );
}
