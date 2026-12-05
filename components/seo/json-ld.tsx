import { safeJsonLdStringify } from "@/lib/ai-discovery";
import { LEGAL_ENTITY } from "@/lib/legal-entity";

export interface BreadcrumbItem {
  name: string;
  url: string;
}

export function JsonLdScript({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: safeJsonLdStringify(data),
      }}
    />
  );
}

export function buildBreadcrumbJsonLd(items: BreadcrumbItem[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function buildPlatformEntityGraph(offers: Record<string, unknown>[]): Record<string, unknown> {
  const baseUrl = `${LEGAL_ENTITY.website}/`;
  const description =
    "ShipSprint: no-code app landing page builder for indie iOS and Android developers.";

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${baseUrl}#organization`,
        name: LEGAL_ENTITY.brand,
        legalName: LEGAL_ENTITY.tradingName,
        url: baseUrl,
        description,
        founder: {
          "@type": "Person",
          name: LEGAL_ENTITY.operatorName,
        },
        address: {
          "@type": "PostalAddress",
          addressCountry: "IN",
        },
        contactPoint: [
          {
            "@type": "ContactPoint",
            contactType: "customer support",
            email: LEGAL_ENTITY.supportEmail,
          },
          {
            "@type": "ContactPoint",
            contactType: "legal",
            email: LEGAL_ENTITY.legalEmail,
          },
        ],
        logo: {
          "@type": "ImageObject",
          url: `${LEGAL_ENTITY.website}/logo.png`,
          width: 796,
          height: 133,
        },
      },
      {
        "@type": "WebSite",
        "@id": `${baseUrl}#website`,
        url: baseUrl,
        name: LEGAL_ENTITY.brand,
        description,
        publisher: {
          "@id": `${baseUrl}#organization`,
        },
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${baseUrl}#software`,
        name: LEGAL_ENTITY.brand,
        url: baseUrl,
        description,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        publisher: {
          "@id": `${baseUrl}#organization`,
        },
        ...(offers.length > 0 ? { offers } : {}),
      },
    ],
  };
}
