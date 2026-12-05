"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { isMarketingHost, isMarketingPath } from "@/lib/consent";

/**
 * Scopes Lenis smooth scrolling strictly to the public marketing surface
 * (marketing host + marketing path) and honors `prefers-reduced-motion`.
 *
 * Auth pages (/login, /signup), dashboard/editor routes, and customer sites
 * never mount a background `requestAnimationFrame` loop or intercept wheel input.
 */
export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === "undefined") return;

    const rootDomain =
      process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? process.env.ROOT_DOMAIN ?? null;

    if (
      !isMarketingPath(pathname) ||
      !isMarketingHost(window.location.hostname, rootDomain) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      window.matchMedia("(pointer: coarse)").matches
    ) {
      return;
    }

    let cancelled = false;
    let rafId = 0;
    let lenisInstance: { raf: (t: number) => void; destroy: () => void } | null =
      null;

    void import("lenis").then(({ default: Lenis }) => {
      if (cancelled) return;

      const lenis = new Lenis({
        duration: 1.2,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });
      lenisInstance = lenis;

      function raf(time: number) {
        if (cancelled) return;
        lenis.raf(time);
        rafId = requestAnimationFrame(raf);
      }

      rafId = requestAnimationFrame(raf);
    });

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      lenisInstance?.destroy();
    };
  }, [pathname]);

  return <>{children}</>;
}
