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

const PLATFORM_ENTITY_DESCRIPTION =
  "ShipSprint: no-code app landing page builder for indie iOS and Android developers.";

export function buildOrganizationNode(): Record<string, unknown> {
  const baseUrl = `${LEGAL_ENTITY.website}/`;

  return {
    "@type": "Organization",
    "@id": `${baseUrl}#organization`,
    name: LEGAL_ENTITY.brand,
    legalName: LEGAL_ENTITY.tradingName,
    url: baseUrl,
    description: PLATFORM_ENTITY_DESCRIPTION,
    founder: {
      "@type": "Person",
      name: LEGAL_ENTITY.operatorName,
    },
    foundingLocation: {
      "@type": "Country",
      name: LEGAL_ENTITY.country,
    },
    areaServed: "Worldwide",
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
  };
}

export function buildBreadcrumbNode(items: BreadcrumbItem[]): Record<string, unknown> {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function buildSubpageEntityGraph(
  items: BreadcrumbItem[],
  offers?: Record<string, unknown>[]
): Record<string, unknown> {
  const baseUrl = `${LEGAL_ENTITY.website}/`;
  const graph: Record<string, unknown>[] = [
    buildOrganizationNode(),
    {
      "@type": "WebSite",
      "@id": `${baseUrl}#website`,
      url: baseUrl,
      name: LEGAL_ENTITY.brand,
      description: PLATFORM_ENTITY_DESCRIPTION,
      publisher: {
        "@id": `${baseUrl}#organization`,
      },
    },
    buildBreadcrumbNode(items),
  ];

  if (offers) {
    graph.push(buildSoftwareNode(offers));
  }

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}

export function buildArticleEntityGraph(options: {
  items: BreadcrumbItem[];
  headline: string;
  description: string;
  url: string;
  datePublished: string;
  dateModified: string;
}): Record<string, unknown> {
  const baseUrl = `${LEGAL_ENTITY.website}/`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      buildOrganizationNode(),
      {
        "@type": "WebSite",
        "@id": `${baseUrl}#website`,
        url: baseUrl,
        name: LEGAL_ENTITY.brand,
        description: PLATFORM_ENTITY_DESCRIPTION,
        publisher: {
          "@id": `${baseUrl}#organization`,
        },
      },
      buildBreadcrumbNode(options.items),
      {
        "@type": "Article",
        "@id": `${options.url}#article`,
        headline: options.headline,
        description: options.description,
        datePublished: options.datePublished,
        dateModified: options.dateModified,
        mainEntityOfPage: {
          "@type": "WebPage",
          "@id": options.url,
        },
        author: {
          "@type": "Person",
          name: LEGAL_ENTITY.operatorName,
          url: `${LEGAL_ENTITY.website}/about`,
        },
        publisher: {
          "@id": `${baseUrl}#organization`,
        },
        image: `${LEGAL_ENTITY.website}/og-image.jpg`,
      },
    ],
  };
}

export function buildItemListEntityGraph(options: {
  items: BreadcrumbItem[];
  listName: string;
  listUrl: string;
  listItems: Array<{ name: string; description: string; url?: string }>;
}): Record<string, unknown> {
  const baseUrl = `${LEGAL_ENTITY.website}/`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      buildOrganizationNode(),
      {
        "@type": "WebSite",
        "@id": `${baseUrl}#website`,
        url: baseUrl,
        name: LEGAL_ENTITY.brand,
        description: PLATFORM_ENTITY_DESCRIPTION,
        publisher: {
          "@id": `${baseUrl}#organization`,
        },
      },
      buildBreadcrumbNode(options.items),
      {
        "@type": "ItemList",
        "@id": `${options.listUrl}#itemlist`,
        name: options.listName,
        url: options.listUrl,
        numberOfItems: options.listItems.length,
        itemListElement: options.listItems.map((entry, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: entry.name,
          description: entry.description,
          ...(entry.url ? { url: entry.url } : {}),
        })),
      },
    ],
  };
}

export function buildSoftwareNode(offers: Record<string, unknown>[]): Record<string, unknown> {
  const baseUrl = `${LEGAL_ENTITY.website}/`;

  return {
    "@type": "SoftwareApplication",
    "@id": `${baseUrl}#software`,
    name: LEGAL_ENTITY.brand,
    url: baseUrl,
    description: PLATFORM_ENTITY_DESCRIPTION,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    image: `${LEGAL_ENTITY.website}/og-image.jpg`,
    screenshot: `${LEGAL_ENTITY.website}/shipsprint-phone-mockup.png`,
    featureList: [
      "No-code iOS and Android app landing pages",
      "Official App Store and Google Play badges with QR codes",
      "Real iPhone device preview frames",
      "Custom domains with automatic Let's Encrypt TLS",
      "Cookieless store tap tracking",
    ],
    publisher: {
      "@id": `${baseUrl}#organization`,
    },
    ...(offers.length > 0 ? { offers } : {}),
  };
}

export function buildPlatformEntityGraph(offers: Record<string, unknown>[]): Record<string, unknown> {
  const baseUrl = `${LEGAL_ENTITY.website}/`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      buildOrganizationNode(),
      {
        "@type": "WebSite",
        "@id": `${baseUrl}#website`,
        url: baseUrl,
        name: LEGAL_ENTITY.brand,
        description: PLATFORM_ENTITY_DESCRIPTION,
        publisher: {
          "@id": `${baseUrl}#organization`,
        },
      },
      buildSoftwareNode(offers),
    ],
  };
}
