"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

/**
 * Seasonal canvas backdrop for the auth screens (`/login`, `/signup`).
 *
 * - Light appearance (system light): falling autumn leaves (`falling-leaves`)
 * - Dark appearance (system dark): snowfall (`react-snowfall`)
 *
 * The app theme follows the OS `prefers-color-scheme` (Tailwind `dark:`
 * variant), so the effect is keyed off that media query and switches live
 * when the visitor toggles their system appearance. Only one animation is
 * ever mounted at a time, each package is lazy-loaded through
 * `next/dynamic` so the unused one is never downloaded, and nothing renders
 * for visitors who prefer reduced motion (`react-snowfall` has no built-in
 * gate; `falling-leaves` also gates itself). The effect renders nothing
 * during SSR/first paint, so there is no hydration mismatch.
 *
 * The parent page must be `relative` (this layer is `absolute inset-0`)
 * with its content above it (`relative z-10`).
 */

const FallingLeaves = dynamic(
  () => import("falling-leaves/react").then((m) => m.FallingLeaves),
  { ssr: false }
);

const Snowfall = dynamic(
  () => import("react-snowfall").then((m) => m.Snowfall),
  { ssr: false }
);

export type SeasonalEffect = "leaves" | "snow" | null;

export function resolveSeasonalEffect(
  prefersDark: boolean,
  prefersReducedMotion: boolean
): SeasonalEffect {
  if (prefersReducedMotion) return null;
  return prefersDark ? "snow" : "leaves";
}

export function AuthSeasonalBackground() {
  const [effect, setEffect] = useState<SeasonalEffect>(null);

  useEffect(() => {
    const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const reducedMotionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    const sync = () => {
      setEffect(
        resolveSeasonalEffect(darkQuery.matches, reducedMotionQuery.matches)
      );
    };

    sync();
    darkQuery.addEventListener("change", sync);
    reducedMotionQuery.addEventListener("change", sync);
    return () => {
      darkQuery.removeEventListener("change", sync);
      reducedMotionQuery.removeEventListener("change", sync);
    };
  }, []);

  if (!effect) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {effect === "snow" ? (
        <Snowfall
          color="rgba(255, 255, 255, 0.9)"
          snowflakeCount={120}
          radius={[0.5, 2.5]}
          speed={[0.8, 2.2]}
          wind={[-0.5, 1.5]}
        />
      ) : (
        <FallingLeaves
          count={30}
          opacity={0.9}
          shapes={["maple", "oak", "birch", "ginkgo"]}
        />
      )}
    </div>
  );
}
