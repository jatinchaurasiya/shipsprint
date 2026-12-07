import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ComparePageTemplate } from "@/components/marketing/compare-page";
import { ALTERNATIVE_PAGES } from "@/lib/alternative-pages";
import { buildMarketingMetadata } from "@/lib/seo-metadata";

export const revalidate = 300;

export function generateStaticParams() {
  return Object.keys(ALTERNATIVE_PAGES).map((slug) => ({ slug }));
}

export async function generateMetadata(props: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await props.params;
  const page = ALTERNATIVE_PAGES[slug];
  if (!page) return {};

  return buildMarketingMetadata({
    title: page.titleTag,
    description: page.metaDescription,
    path: page.path,
  });
}

export default async function AlternativeDetailPage(props: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await props.params;
  const page = ALTERNATIVE_PAGES[slug];
  if (!page) notFound();

  return <ComparePageTemplate data={page} />;
}
