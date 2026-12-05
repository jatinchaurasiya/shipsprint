/* Hallmark · pre-emit critique: P5 H5 E5 S5 R5 V5 */
/**
 * Editor data types, domain helpers, and viewport configuration.
 * Adheres to Hallmark anti-slop guidelines: locked tokens, honest copy,
 * and multi-viewport responsive baselines.
 */

import type {
  DomainStatus,
  SslStatus,
  ReleaseInfo,
  SitePage,
} from "@/types/database";

export interface DnsInstructions {
  ownership: { type: string; name: string; value: string; note: string };
  routing: { type: string; name: string; value: string; note: string };
}

export interface DomainState {
  status: DomainStatus | null;
  ssl_status: SslStatus | null;
  dns_resolves?: boolean;
  instructions?: DnsInstructions | null;
}

export type EditorSectionId =
  | "hero"
  | "impacts"
  | "features"
  | "how"
  | "store"
  | "screenshots"
  | "logos"
  | "release"
  | "pages"
  | "footer"
  | "domain"
  | "ai_discovery";

export interface EditorSection {
  id: EditorSectionId;
  label: string;
  badge?: number | string;
}

export type ViewportMode = "desktop" | "tablet" | "mobile";

export interface ViewportConfig {
  name: string;
  widthClass: string;
  maxHeightClass: string;
  label: string;
  dimensions: string;
}

export const VIEWPORT_CONFIGS: Record<ViewportMode, ViewportConfig> = {
  desktop: {
    name: "Desktop",
    widthClass: "w-full max-w-6xl",
    maxHeightClass: "max-h-full",
    label: "preview.shipsprint.site",
    dimensions: "Fluid",
  },
  tablet: {
    name: "Tablet",
    widthClass: "w-[768px] max-w-full",
    maxHeightClass: "max-h-[1024px]",
    label: "preview.shipsprint.site · 768px",
    dimensions: "768 × 1024",
  },
  mobile: {
    name: "Mobile",
    widthClass: "w-[375px] max-w-full",
    maxHeightClass: "max-h-[812px]",
    label: "preview.shipsprint.site · 375px",
    dimensions: "375 × 812",
  },
};

/** Human-readable domain verification status. Never claims TLS exists prematurely. */
export function domainStatusCopy(state: DomainState | null): {
  label: string;
  detail: string;
  tone: "amber" | "emerald" | "red";
} {
  switch (state?.status) {
    case "active":
      return {
        label: "Active",
        detail: "DNS verified and a certificate has been issued.",
        tone: "emerald",
      };
    case "pending_validation":
      return {
        label: "Waiting for DNS",
        detail:
          "Ownership verified. Add the routing record so traffic reaches this site.",
        tone: "amber",
      };
    case "failed":
      return {
        label: "Verification failed",
        detail: "The expected DNS records were not found. Check them and retry.",
        tone: "red",
      };
    case "pending_dns":
    default:
      return {
        label: "Pending DNS",
        detail:
          "Add the ownership TXT record below. Nothing goes live until DNS resolves.",
        tone: "amber",
      };
  }
}

/** Generates a collision-resistant unique identifier for features. */
export function generateFeatureId(): string {
  return `feat-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Generates a collision-resistant id for an editor page.
 *
 * M2: `page-${Date.now()}` collided when two pages were created in the same
 * millisecond. A UUID suffix makes collisions practically impossible, and an
 * `existing` list lets the caller guarantee uniqueness within the document.
 */
export function generatePageId(
  prefix: "page" | "blog",
  existing: string[] = []
): string {
  const random =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  let id = `${prefix}-${Date.now().toString(36)}-${random}`;
  while (existing.includes(id)) id = `${id}-${existing.length}`;
  return id;
}

/**
 * Merges generated default pages with the pages the user has actually saved.
 *
 * M2: the editor used to fabricate defaults on every render and persist the
 * whole fabricated array on the first edit (with `updated_at = now`). The
 * defaults are now display-only: a saved page overrides its default by id (or
 * by slug for system pages), and anything else saved is appended.
 */
export function mergePageLists(
  defaults: SitePage[],
  saved: SitePage[]
): SitePage[] {
  const merged = [...defaults];
  for (const page of saved) {
    const index = merged.findIndex(
      (candidate) =>
        candidate.id === page.id ||
        (candidate.is_system && page.is_system && candidate.slug === page.slug)
    );
    if (index === -1) merged.push(page);
    else merged[index] = page;
  }
  return merged;
}

/** Upserts one page into the saved list without touching the defaults. */
export function upsertPage(saved: SitePage[], page: SitePage): SitePage[] {
  const index = saved.findIndex((candidate) => candidate.id === page.id);
  if (index === -1) return [...saved, page];
  const next = [...saved];
  next[index] = page;
  return next;
}

/**
 * Clamps a numeric text input into a range.
 *
 * M2: `parseInt(v) || 5` could not be cleared and could not be clamped.
 * Returns undefined for an empty/invalid value so the field can be cleared.
 */
export function clampNumericInput(
  raw: string,
  min: number,
  max: number
): number | undefined {
  if (raw.trim() === "") return undefined;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return undefined;
  return Math.min(max, Math.max(min, parsed));
}

/** Parses multiline release notes into trimmed, non-empty bullet points. */
export function parseReleaseNotes(raw: string): string[] {
  return raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

/**
 * Formats a stored date for display in UTC, with a fallback for invalid input.
 *
 * M3c: the renderers called `toLocaleDateString` without a `timeZone`, so the
 * server (UTC) and the client (local time) could disagree on the calendar day
 * near midnight and trigger a hydration mismatch. The date in the database is
 * UTC, so the display is too. Shared by the public renderers.
 */
export function formatUtcDate(
  rawDate: string | null | undefined,
  fallback = "Recently published"
): string {
  if (!rawDate) return fallback;
  const date = new Date(rawDate);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export const BLANK_RELEASE: ReleaseInfo = {
  eyebrow: "",
  title: "",
  description: "",
  version: "",
  rating: "",
  rating_count: "",
  age_rating: "",
  chart_rank: "",
  release_notes: [],
  image_url: "",
};

/**
 * Converts a WheelEvent delta in pixels, lines, or pages into CSS pixels.
 */
export function normalizeWheelDelta(
  delta: number,
  deltaMode: number,
  pageSize: number
): number {
  if (!Number.isFinite(delta) || delta === 0) return 0;
  if (deltaMode === 1) return delta * 16;
  if (deltaMode === 2) return delta * (pageSize > 0 ? pageSize : 320);
  return delta;
}

/**
 * Computes the horizontal scroll offset to apply for a mouse wheel event over a
 * horizontal-only scroll strip. Translates vertical wheel motion (deltaY) into
 * sideways scrolling when the container overflows horizontally, while leaving
 * native horizontal trackpad/Shift+wheel (deltaX) and zoom gestures untouched.
 */
export function getHorizontalWheelStep(params: {
  deltaX: number;
  deltaY: number;
  deltaMode: number;
  clientWidth: number;
  scrollWidth: number;
  ctrlKey?: boolean;
  metaKey?: boolean;
}): number {
  if (params.ctrlKey || params.metaKey) return 0;
  if (params.scrollWidth <= params.clientWidth) return 0;

  const normX = normalizeWheelDelta(
    params.deltaX,
    params.deltaMode,
    params.clientWidth
  );
  const normY = normalizeWheelDelta(
    params.deltaY,
    params.deltaMode,
    params.clientWidth
  );

  if (normY !== 0 && Math.abs(normY) > Math.abs(normX)) {
    return normY;
  }
  return 0;
}

/**
 * Determines whether a horizontal scroll container can scroll left or right.
 */
export function computeHorizontalScrollEdges(
  scrollLeft: number,
  clientWidth: number,
  scrollWidth: number,
  threshold = 2
): { canScrollLeft: boolean; canScrollRight: boolean } {
  const hasOverflow = scrollWidth - clientWidth > threshold;
  if (!hasOverflow) {
    return { canScrollLeft: false, canScrollRight: false };
  }
  return {
    canScrollLeft: scrollLeft > threshold,
    canScrollRight: scrollLeft + clientWidth < scrollWidth - threshold,
  };
}
