import type { Metadata } from "next";
import { UseCasePageTemplate } from "@/components/marketing/use-case-page";
import { buildMarketingMetadata } from "@/lib/seo-metadata";
import { USE_CASE_PAGES } from "@/lib/use-case-pages";

export const revalidate = 300;

const page = USE_CASE_PAGES["google-play-landing-page"]!;

export const metadata: Metadata = buildMarketingMetadata({
  title: page.titleTag,
  description: page.metaDescription,
  path: page.path,
});

export default function GooglePlayLandingPage() {
  return <UseCasePageTemplate data={page} />;
}
