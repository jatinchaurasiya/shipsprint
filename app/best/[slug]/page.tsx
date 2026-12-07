import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RoundupPageTemplate } from "@/components/marketing/roundup-page";
import { BEST_PAGES } from "@/lib/best-pages";
import { buildMarketingMetadata } from "@/lib/seo-metadata";

export const revalidate = 300;

export function generateStaticParams() {
  return Object.keys(BEST_PAGES).map((slug) => ({ slug }));
}

export async function generateMetadata(props: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await props.params;
  const page = BEST_PAGES[slug];
  if (!page) return {};

  return buildMarketingMetadata({
    title: page.titleTag,
    description: page.metaDescription,
    path: page.path,
  });
}

export default async function BestRoundupPage(props: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await props.params;
  const page = BEST_PAGES[slug];
  if (!page) notFound();

  return <RoundupPageTemplate data={page} />;
}
