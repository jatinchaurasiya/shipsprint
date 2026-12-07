import type { Metadata } from "next";
import { ComparePageTemplate } from "@/components/marketing/compare-page";
import { COMPARE_PAGES } from "@/lib/compare-pages";
import { buildMarketingMetadata } from "@/lib/seo-metadata";

export const revalidate = 300;

const data = COMPARE_PAGES["shipsprint-vs-unicorn-platform"]!;

export const metadata: Metadata = buildMarketingMetadata({
  title: data.titleTag,
  description: data.metaDescription,
  path: data.path,
});

export default function CompareUnicornPlatformPage() {
  return <ComparePageTemplate data={data} />;
}
