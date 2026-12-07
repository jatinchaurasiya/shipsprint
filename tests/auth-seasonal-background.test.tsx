import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import {
  AuthSeasonalBackground,
  resolveSeasonalEffect,
} from "@/components/auth/auth-seasonal-background";

const ROOT = process.cwd();
const read = (relPath: string) => readFileSync(join(ROOT, relPath), "utf8");

describe("resolveSeasonalEffect", () => {
  it("selects falling leaves in light mode when motion is allowed", () => {
    expect(resolveSeasonalEffect(false, false)).toBe("leaves");
  });

  it("selects snowfall in dark mode when motion is allowed", () => {
    expect(resolveSeasonalEffect(true, false)).toBe("snow");
  });

  it("disables seasonal effects when reduced motion is preferred", () => {
    expect(resolveSeasonalEffect(false, true)).toBeNull();
    expect(resolveSeasonalEffect(true, true)).toBeNull();
  });
});

describe("AuthSeasonalBackground", () => {
  it("renders empty markup during SSR so there is no hydration mismatch", () => {
    expect(renderToStaticMarkup(<AuthSeasonalBackground />)).toBe("");
  });

  it("lazy-loads falling-leaves and react-snowfall with ssr: false", () => {
    const src = read("components/auth/auth-seasonal-background.tsx");
    expect(src).toContain('import("falling-leaves/react")');
    expect(src).toContain('import("react-snowfall")');
    expect(src).toContain("ssr: false");
  });

  it("wires prefers-color-scheme and prefers-reduced-motion media queries with cleanup", () => {
    const src = read("components/auth/auth-seasonal-background.tsx");
    expect(src).toContain("(prefers-color-scheme: dark)");
    expect(src).toContain("(prefers-reduced-motion: reduce)");
    expect(src).toContain("addEventListener");
    expect(src).toContain("removeEventListener");
    expect(src).toContain('aria-hidden="true"');
    expect(src).toContain("pointer-events-none");
  });

  it("declares falling-leaves and react-snowfall in package.json dependencies", () => {
    const pkg = JSON.parse(read("package.json")) as {
      dependencies?: Record<string, string>;
    };
    expect(pkg.dependencies?.["falling-leaves"]).toBeTruthy();
    expect(pkg.dependencies?.["react-snowfall"]).toBeTruthy();
  });

  it("mounts AuthSeasonalBackground behind content on both /login and /signup", () => {
    for (const pagePath of [
      "app/(auth)/login/page.tsx",
      "app/(auth)/signup/page.tsx",
    ]) {
      const src = read(pagePath);
      expect(src).toContain("<AuthSeasonalBackground />");
      expect(src).toContain("relative isolate min-h-screen");
      expect(src).toContain("relative z-10");
    }
  });
});

