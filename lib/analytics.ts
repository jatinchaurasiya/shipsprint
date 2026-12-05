import type {
  AnalyticsCtaRow,
  AnalyticsDailyRow,
  AnalyticsSourceRow,
} from "@/types/database";

/**
 * CTA analytics: which store a click belongs to.
 *
 * The navbar "Get the app" button used to report `button_type: "nav_download"`,
 * a label that names no store. The dashboard only ever matched the button type
 * against `app_store` / `play_store`, so every header download click was filed
 * under "Other Buttons" and the iOS/Android split silently under-counted both
 * stores.
 *
 * Two things fix that, and both are needed:
 *
 *   1. The renderer emits a store-specific type (`app_store_nav` /
 *      `play_store_nav`), which only helps clicks from now on.
 *   2. The store of an already-recorded click is resolved when it is read.
 *      `analytics_events` is append-only, and each legacy `nav_download` row
 *      recorded the destination it opened in `meta.target_url`, so the store is
 *      recoverable without rewriting history. `site_analytics_cta` does that in
 *      SQL and exposes the result as a `store` column.
 *
 * This module consumes that column. The button-type fallback exists only so a
 * database where migration 007 has not been applied yet keeps working exactly
 * as before instead of rendering nothing.
 */

export type CtaStore = "apple" | "google" | "other";



/** Mirrors the SQL classification so both sides agree on the same labels. */
const APPLE_BUTTON = /(app_store|ios|apple)/;
const GOOGLE_BUTTON = /(play_store|android|google)/;

/**
 * The two storefront hosts each store publishes to.
 *
 * Matched against the parsed hostname rather than as a substring of the URL:
 * "https://apps.apple.com.evil.example/app" contains the Apple host but is not
 * Apple, and counting it as an iOS download would let any lookalike link
 * inflate the store totals.
 */
const APPLE_HOSTS = new Set(["apps.apple.com", "itunes.apple.com"]);
const GOOGLE_HOSTS = new Set(["play.google.com", "market.android.com"]);

/**
 * The store a destination URL belongs to, or 'other' when it names neither.
 *
 * Used when tagging a click, so the recorded `button_type` describes the link
 * the visitor actually followed rather than which form field happened to be
 * filled in. Someone who pastes a Play Store link into the App Store field
 * would otherwise be reported as an iOS download.
 */
export function storeFromUrl(url: string | null | undefined): CtaStore {
  const value = url?.trim();
  if (!value) return "other";

  let host: string;
  try {
    host = new URL(value).hostname.toLowerCase();
  } catch {
    return "other";
  }

  if (APPLE_HOSTS.has(host)) return "apple";
  if (GOOGLE_HOSTS.has(host)) return "google";
  return "other";
}

/**
 * Resolves the store for one `site_analytics_cta` row.
 *
 * The view's `store` value is authoritative. Anything else — a missing column
 * from an unapplied migration, or an unexpected label — falls back to matching
 * the button type, which is the pre-migration behaviour.
 */
export function resolveCtaStore(row: {
  store?: string | null;
  button_type?: string | null;
}): CtaStore {
  const explicit = row.store?.trim().toLowerCase();
  if (explicit === "apple" || explicit === "google" || explicit === "other") {
    return explicit;
  }

  const button = row.button_type?.trim().toLowerCase() ?? "";
  if (APPLE_BUTTON.test(button)) return "apple";
  if (GOOGLE_BUTTON.test(button)) return "google";
  return "other";
}

/**
 * Computes non-colliding x-axis tick indices for timeline bar charts.
 *
 * Squeezing 30 or 90 dates under narrow bar columns causes text overlap.
 * This adaptive stride guarantees:
 *   - 7D shows all 7 days (with responsive mobile labels)
 *   - 30D shows ~6 uniformly spaced ticks (every 5-6 days) starting at 0 and ending on the exact last day
 *   - 90D shows ~7 uniformly spaced ticks (every 14-15 days) starting at 0 and ending on the exact last day
 *   - No two ticks ever collide or get truncated at the end boundary
 */
export function getChartTickIndices(
  totalPoints: number,
  period: "7d" | "30d" | "90d"
): Set<number> {
  if (totalPoints <= 0) return new Set();
  if (totalPoints === 1) return new Set([0]);

  if (period === "7d") {
    return new Set(Array.from({ length: totalPoints }, (_, i) => i));
  }

  const targetTicks = period === "30d" ? 6 : 7;
  const tickCount = Math.min(totalPoints, targetTicks);
  const step = (totalPoints - 1) / (tickCount - 1);

  const indices = new Set<number>();
  for (let i = 0; i < tickCount; i++) {
    indices.add(Math.round(i * step));
  }
  return indices;
}

export type AnalyticsPeriod = "7d" | "30d" | "90d";

export interface AnalyticsTimelinePoint {
  date: string;
  label: string;
  shortLabel: string;
  fullDate: string;
  views: number;
  clicks: number;
}

export interface AnalyticsAggregation {
  pageViews: number;
  /** Every button click in the window (the chart's click series). */
  buttonClicks: number;
  appStoreClicks: number;
  playStoreClicks: number;
  otherClicks: number;
  /** App Store + Google Play: real store download intent. */
  storeClicks: number;
  /**
   * Apple + Google + other. The split panel divides by this, not by
   * `buttonClicks`, so its bars always sum to 100%.
   */
  splitTotal: number;
  ctr: string;
  devices: { mobile: number; tablet: number; desktop: number };
  topReferrers: [string, number][];
  timeline: AnalyticsTimelinePoint[];
  maxDayViews: number;
}

export interface AggregateAnalyticsInput {
  dailySummary: AnalyticsDailyRow[];
  sources: AnalyticsSourceRow[];
  cta: AnalyticsCtaRow[];
  /** UTC day (YYYY-MM-DD) the server queried from. */
  windowStart: string;
  /** Number of days the server queried (already clamped per plan). */
  windowDays: number;
  period: AnalyticsPeriod;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Builds the UTC day axis from the server's window.
 *
 * M3b: the client used to rebuild the axis from `new Date()`. A request that
 * straddled UTC midnight could drop the oldest day that the server had
 * returned. Using the same `windowStart`/`windowDays` as the query keeps the
 * chart and the database window identical.
 */
function buildDayAxis(windowStart: string, windowDays: number): string[] {
  const parsed = new Date(`${windowStart}T00:00:00Z`);
  const days = Math.max(1, Math.floor(windowDays));
  if (Number.isNaN(parsed.getTime())) {
    const now = new Date();
    const today = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
    );
    return Array.from({ length: days }, (_, i) =>
      new Date(today.getTime() - (days - 1 - i) * DAY_MS)
        .toISOString()
        .slice(0, 10)
    );
  }
  return Array.from({ length: days }, (_, i) =>
    new Date(parsed.getTime() + i * DAY_MS).toISOString().slice(0, 10)
  );
}

/**
 * Aggregates the analytics views for the dashboard.
 *
 * One pure function shared by the view and the tests, so the displayed numbers
 * and the assertions can never drift (M3).
 */
export function aggregateAnalytics({
  dailySummary,
  sources,
  cta,
  windowStart,
  windowDays,
  period,
}: AggregateAnalyticsInput): AnalyticsAggregation {
  let mobile = 0;
  let tablet = 0;
  let desktop = 0;

  const axis = buildDayAxis(windowStart, windowDays);
  const dailyMap: Record<string, { views: number; clicks: number }> = {};
  for (const day of axis) dailyMap[day] = { views: 0, clicks: 0 };

  for (const row of dailySummary) {
    const dayKey = typeof row.day === "string" ? row.day.slice(0, 10) : "";
    const bucket = dayKey ? dailyMap[dayKey] : undefined;
    if (!bucket) continue;

    bucket.views += Number(row.page_views) || 0;
    bucket.clicks += Number(row.button_clicks) || 0;
    mobile += Number(row.mobile) || 0;
    tablet += Number(row.tablet) || 0;
    desktop += Number(row.desktop) || 0;
  }

  let appStoreClicks = 0;
  let playStoreClicks = 0;
  let otherClicks = 0;

  for (const row of cta) {
    const dayKey = typeof row.day === "string" ? row.day.slice(0, 10) : "";
    if (!dayKey || !dailyMap[dayKey]) continue;

    const clicks = Number(row.clicks) || 0;
    const store = resolveCtaStore(row);

    if (store === "apple") appStoreClicks += clicks;
    else if (store === "google") playStoreClicks += clicks;
    else otherClicks += clicks;
  }

  const refMap: Record<string, number> = {};
  for (const src of sources) {
    const dayKey = typeof src.day === "string" ? src.day.slice(0, 10) : "";
    if (!dayKey || !dailyMap[dayKey]) continue;

    const rawRef = (src.source || "").trim();
    const ref = rawRef.toLowerCase() === "direct" || !rawRef ? "Direct" : rawRef;
    refMap[ref] = (refMap[ref] || 0) + (Number(src.views) || 0);
  }

  const topReferrers = Object.entries(refMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const timeline: AnalyticsTimelinePoint[] = Object.entries(dailyMap).map(
    ([date, data]) => {
      const day = new Date(`${date}T00:00:00Z`);
      return {
        date,
        label: day.toLocaleDateString("en-US", {
          timeZone: "UTC",
          weekday: period === "7d" ? "short" : undefined,
          month: "numeric",
          day: "numeric",
        }),
        shortLabel: day.toLocaleDateString("en-US", {
          timeZone: "UTC",
          weekday: period === "7d" ? "short" : undefined,
          month: period === "7d" ? undefined : "numeric",
          day: period === "7d" ? undefined : "numeric",
        }),
        fullDate: day.toLocaleDateString("en-US", {
          timeZone: "UTC",
          weekday: "short",
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
        views: data.views,
        clicks: data.clicks,
      };
    }
  );

  const pageViews = timeline.reduce((acc, d) => acc + d.views, 0);
  const buttonClicks = timeline.reduce((acc, d) => acc + d.clicks, 0);
  const storeClicks = appStoreClicks + playStoreClicks;
  const splitTotal = storeClicks + otherClicks;

  const ctr =
    pageViews > 0 ? ((storeClicks / pageViews) * 100).toFixed(1) : "0.0";

  const maxDayViews = Math.max(
    1,
    ...timeline.map((d) => Math.max(d.views, d.clicks))
  );

  return {
    pageViews,
    buttonClicks,
    appStoreClicks,
    playStoreClicks,
    otherClicks,
    storeClicks,
    splitTotal,
    ctr,
    devices: { mobile, tablet, desktop },
    topReferrers,
    timeline,
    maxDayViews,
  };
}