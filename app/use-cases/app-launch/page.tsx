import type { Metadata } from "next";
import { UseCasePageTemplate } from "@/components/marketing/use-case-page";
import { buildMarketingMetadata } from "@/lib/seo-metadata";
import { USE_CASE_PAGES } from "@/lib/use-case-pages";

const data = USE_CASE_PAGES["app-launch"]!;

export const revalidate = 300;

export const metadata: Metadata = buildMarketingMetadata({
  title: data.titleTag,
  description: data.metaDescription,
  path: data.path,
});

export default function AppLaunchUseCasePage() {
  return <UseCasePageTemplate data={data} />;
}
