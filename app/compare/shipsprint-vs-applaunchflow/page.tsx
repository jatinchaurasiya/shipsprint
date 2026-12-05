import type { Metadata } from "next";
import { ComparePageTemplate } from "@/components/marketing/compare-page";
import { COMPARE_PAGES } from "@/lib/compare-pages";
import { buildMarketingMetadata } from "@/lib/seo-metadata";

const data = COMPARE_PAGES["shipsprint-vs-applaunchflow"]!;

export const revalidate = 300;

export const metadata: Metadata = buildMarketingMetadata({
  title: data.titleTag,
  description: data.metaDescription,
  path: data.path,
});

export default function CompareAppLaunchFlowPage() {
  return <ComparePageTemplate data={data} />;
}
