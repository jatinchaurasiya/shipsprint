import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { UseCasePageTemplate } from "@/components/marketing/use-case-page";
import { buildMarketingMetadata } from "@/lib/seo-metadata";
import { USE_CASE_PAGES } from "@/lib/use-case-pages";

export const revalidate = 300;

const DYNAMIC_USE_CASE_SLUGS = [
  "waitlist-landing-page",
  "pre-launch-landing-page",
  "product-hunt-launch",
  "beta-testing-landing-page",
  "app-downloads",
] as const;

export function generateStaticParams() {
  return DYNAMIC_USE_CASE_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata(props: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await props.params;
  const page = USE_CASE_PAGES[slug];
  if (!page || !page.path.startsWith("/use-cases/")) return {};

  return buildMarketingMetadata({
    title: page.titleTag,
    description: page.metaDescription,
    path: page.path,
  });
}

export default async function DynamicUseCasePage(props: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await props.params;
  const page = USE_CASE_PAGES[slug];
  if (!page || !page.path.startsWith("/use-cases/")) notFound();

  return <UseCasePageTemplate data={page} />;
}
