import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  aggregateAnalytics,
  getChartTickIndices,
} from "@/lib/analytics";
import { formatUtcDate } from "@/lib/editor";

/**
 * M3 regression guard — analytics math and timezone bugs.
 *
 * The audit found the store-split panel dividing by a different total than its
 * numerators came from (bars under 100%, headline over-counting), the client
 * rebuilding the day axis from its own clock instead of the server's query
 * window, and locale dates without a timezone (hydration mismatch near
 * midnight, "Invalid Date" for bad input). The aggregation now lives in
 * lib/analytics.ts, so these tests exercise the real code, not a copy.
 */

const row = (day: string, views: number, clicks: number) => ({
  site_id: "s1",
  day,
  page_views: views,
  button_clicks: clicks,
  mobile: views,
  tablet: 0,
  desktop: 0,
});

describe("M3a — store split is internally consistent", () => {
  const result = aggregateAnalytics({
    dailySummary: [row("2026-12-01", 100, 10)],
    sources: [],
    cta: [
      { site_id: "s1", day: "2026-12-01", button_type: "app_store_hero", store: "apple", clicks: 6 },
      { site_id: "s1", day: "2026-12-01", button_type: "play_store_hero", store: "google", clicks: 3 },
      { site_id: "s1", day: "2026-12-01", button_type: "custom_contact", store: "other", clicks: 1 },
    ],
    windowStart: "2026-12-01",
    windowDays: 1,
    period: "7d",
  });

  it("the split numerators sum to the split denominator", () => {
    expect(result.appStoreClicks + result.playStoreClicks + result.otherClicks).toBe(
      result.splitTotal
    );
    expect(result.splitTotal).toBe(10);
  });

  it("the headline counts real store clicks, not every button", () => {
    expect(result.storeClicks).toBe(9);
    expect(result.buttonClicks).toBe(10);
    expect(result.storeClicks).toBeLessThanOrEqual(result.buttonClicks);
  });

  it("the bars sum to 100% of the split", () => {
    const pct =
      Math.round((result.appStoreClicks / result.splitTotal) * 100) +
      Math.round((result.playStoreClicks / result.splitTotal) * 100) +
      Math.round((result.otherClicks / result.splitTotal) * 100);
    expect(pct).toBe(100);
  });
});

describe("M3b — the day axis is the server's window", () => {
  const days = (n: number, start = "2026-11-01") =>
    Array.from({ length: n }, (_, i) => {
      const d = new Date(`${start}T00:00:00Z`);
      d.setUTCDate(d.getUTCDate() + i);
      return d.toISOString().slice(0, 10);
    });

  it("returns exactly the queried number of days for each period", () => {
    for (const [period, n] of [["7d", 7], ["30d", 30], ["90d", 90]] as const) {
      const result = aggregateAnalytics({
        dailySummary: [],
        sources: [],
        cta: [],
        windowStart: "2026-09-01",
        windowDays: n,
        period,
      });
      expect(result.timeline).toHaveLength(n);
    }
  });

  it("keeps the oldest day the server returned, even at a day boundary", () => {
    const window = days(7);
    const oldest = window[0]!;
    const result = aggregateAnalytics({
      dailySummary: [row(oldest, 5, 1)],
      sources: [],
      cta: [],
      windowStart: oldest,
      windowDays: 7,
      period: "7d",
    });
    expect(result.timeline[0]?.date).toBe(oldest);
    expect(result.timeline[0]?.views).toBe(5);
    expect(result.pageViews).toBe(5);
  });

  it("ignores rows outside the window instead of miscounting them", () => {
    const result = aggregateAnalytics({
      dailySummary: [row("2026-11-30", 9, 9), row("2026-12-01", 4, 1)],
      sources: [],
      cta: [],
      windowStart: "2026-12-01",
      windowDays: 1,
      period: "7d",
    });
    expect(result.pageViews).toBe(4);
    expect(result.buttonClicks).toBe(1);
  });

  it("still produces a correct-length axis for an invalid window start", () => {
    const result = aggregateAnalytics({
      dailySummary: [],
      sources: [],
      cta: [],
      windowStart: "not-a-date",
      windowDays: 7,
      period: "7d",
    });
    expect(result.timeline).toHaveLength(7);
  });
});

describe("M3c — dates are UTC and invalid input has a fallback", () => {
  it("renders the same day on server and client for a near-midnight timestamp", () => {
    // 23:30 UTC on Dec 1 is already Dec 2 in UTC+1; both sides must say Dec 1.
    expect(formatUtcDate("2026-12-01T23:30:00Z")).toBe("Dec 1, 2026");
  });

  it("falls back for empty and invalid dates instead of 'Invalid Date'", () => {
    expect(formatUtcDate("")).toBe("Recently published");
    expect(formatUtcDate(undefined)).toBe("Recently published");
    expect(formatUtcDate("garbage")).toBe("Recently published");
    expect(formatUtcDate("garbage", "No date")).toBe("No date");
  });

  it("the renderers use the shared formatter", () => {
    const page = readFileSync(
      join(process.cwd(), "components/renderer/page-renderer.tsx"),
      "utf8"
    );
    const site = readFileSync(
      join(process.cwd(), "components/renderer/site-renderer.tsx"),
      "utf8"
    );
    for (const src of [page, site]) {
      expect(src).toMatch(/formatUtcDate/);
      expect(src).not.toMatch(/toLocaleDateString\("en-US", \{\s*month: "short"/);
    }
  });
});

describe("M3d — no fake demo numbers in the analytics view", () => {
  it("does not show hardcoded sample metrics as real data", () => {
    const view = readFileSync(
      join(process.cwd(), "components/analytics/analytics-view.tsx"),
      "utf8"
    );
    expect(view).not.toMatch(/4,289/);
    expect(view).not.toMatch(/24\.4%/);
    expect(view).not.toMatch(/Sample Metrics Preview/);
  });
});

describe("chart ticks stay collision-free", () => {
  it("returns in-range, unique, ascending indices", () => {
    for (const period of ["7d", "30d", "90d"] as const) {
      const n = period === "7d" ? 7 : period === "30d" ? 30 : 90;
      const ticks = [...getChartTickIndices(n, period)].sort((a, b) => a - b);
      expect(new Set(ticks).size).toBe(ticks.length);
      expect(ticks[0]).toBe(0);
      expect(ticks[ticks.length - 1]).toBe(n - 1);
      expect(ticks.every((i) => i >= 0 && i < n)).toBe(true);
    }
  });
});
