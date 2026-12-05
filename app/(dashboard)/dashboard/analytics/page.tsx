import { redirect } from "next/navigation";
import {
  createClient,
  extractPlan,
  getProfileWithPlan,
  getServerUser,
} from "@/lib/supabase/server";
import { AnalyticsView } from "@/components/analytics/analytics-view";
import type {
  Site,
  AnalyticsDailyRow,
  AnalyticsSourceRow,
  AnalyticsCtaRow,
} from "@/types/database";

export const dynamic = "force-dynamic";

export type AnalyticsPeriod = "7d" | "30d" | "90d";

interface PageProps {
  searchParams?: Promise<{ period?: string }>;
}

export default async function AnalyticsPage({ searchParams }: PageProps) {
  const [resolvedParams, user] = await Promise.all([
    searchParams ? searchParams : Promise.resolve({} as { period?: string }),
    getServerUser(),
  ]);

  if (!user) {
    redirect("/login?next=%2Fdashboard%2Fanalytics");
  }

  const periodParam = resolvedParams?.period;
  const period: AnalyticsPeriod =
    periodParam === "7d" || periodParam === "90d" ? periodParam : "30d";

  const supabase = await createClient();

  // `getProfileWithPlan` reuses DashboardLayout's cached query; `sites` runs
  // in parallel with it instead of sequentially after.
  const [profile, { data: sites }] = await Promise.all([
    getProfileWithPlan(user.id),
    supabase
      .from("sites")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  const plan = extractPlan(profile);

  const siteList: Site[] = (sites as Site[]) || [];
  const siteIds = siteList.map((s) => s.id);

  let dailySummary: AnalyticsDailyRow[] = [];
  let sources: AnalyticsSourceRow[] = [];
  let ctaBreakdown: AnalyticsCtaRow[] = [];
  // The exact UTC window the queries below use. Passed to the view so the
  // chart axis is built from the same days as the database (M3b) instead of
  // from the client's clock.
  let windowStart = "";
  let windowDays = 0;

  // Query SQL views using the user's authenticated client (security_invoker).
  // Basic and Pro both get analytics (H3): Basic is limited to a 7-day window,
  // Pro gets 7/30/90-day windows, per-site filtering and the full breakdown.
  // The window itself is clamped below — a Basic user who hand-edits the URL
  // to `?period=90d` still only gets 7 days of data.
  if (siteIds.length > 0 && plan.has_analytics_dashboard) {
    const daysMap: Record<AnalyticsPeriod, number> = {
      "7d": 7,
      "30d": 30,
      "90d": 90,
    };
    const numDays = plan.id === "pro" ? daysMap[period] : daysMap["7d"];
    const cutoffDate = new Date();
    cutoffDate.setUTCDate(cutoffDate.getUTCDate() - (numDays - 1));
    const cutoffStr = cutoffDate.toISOString().slice(0, 10);
    windowStart = cutoffStr;
    windowDays = numDays;

    const [summaryRes, sourcesRes, ctaRes] = await Promise.all([
      supabase
        .from("site_analytics_summary")
        .select("*")
        .in("site_id", siteIds)
        .gte("day", cutoffStr)
        .order("day", { ascending: true }),
      supabase
        .from("site_analytics_sources")
        .select("*")
        .in("site_id", siteIds)
        .gte("day", cutoffStr)
        .order("views", { ascending: false })
        .limit(1000),
      supabase
        .from("site_analytics_cta")
        .select("*")
        .in("site_id", siteIds)
        .gte("day", cutoffStr),
    ]);

    dailySummary = (summaryRes.data as AnalyticsDailyRow[]) || [];
    sources = (sourcesRes.data as AnalyticsSourceRow[]) || [];
    ctaBreakdown = (ctaRes.data as AnalyticsCtaRow[]) || [];
  }

  return (
    <AnalyticsView
      sites={siteList}
      dailySummary={dailySummary}
      sources={sources}
      ctaBreakdown={ctaBreakdown}
      plan={plan}
      initialPeriod={period}
      windowStart={windowStart}
      windowDays={windowDays}
    />
  );
}
