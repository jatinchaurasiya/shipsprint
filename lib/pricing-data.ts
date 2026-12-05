import { unstable_cache } from "next/cache";
import {
  fetchCatalogue,
  type CatalogueResult,
  type PricingTier,
} from "@/lib/catalogue";

class CatalogueUnavailableError extends Error {
  constructor(readonly result: Extract<CatalogueResult, { ok: false }>) {
    super(result.detail);
    this.name = "CatalogueUnavailableError";
  }
}

const getCachedCatalogue = unstable_cache(
  async (): Promise<Extract<CatalogueResult, { ok: true }>> => {
    const result = await fetchCatalogue();
    if (!result.ok) throw new CatalogueUnavailableError(result);
    return result;
  },
  ["pricing-catalogue"],
  { revalidate: 300, tags: ["catalogue"] }
);

/**
 * Fetches the active pricing catalogue using a 5-minute ISR cache so public
 * marketing pages remain static/cacheable. Failed fetches throw past
 * `unstable_cache` and degrade explicitly via M1 checks.
 */
export async function getCatalogue(): Promise<CatalogueResult> {
  try {
    return await getCachedCatalogue();
  } catch (error) {
    if (error instanceof CatalogueUnavailableError) return error.result;
    return {
      ok: false,
      reason: "fetch_failed",
      detail: error instanceof Error ? error.message : String(error),
    };
  }
}

export function buildSoftwareOffers(tiers: PricingTier[]): Record<string, unknown>[] {
  return [
    {
      "@type": "Offer",
      name: "Free",
      price: "0",
      priceCurrency: "USD",
      availability: "https://schema.org/OnlineOnly",
      url: "https://shipsprint.site/signup",
    },
    ...tiers.flatMap((tier) => {
      const items: Record<string, unknown>[] = [];
      if (tier.monthly) {
        items.push({
          "@type": "Offer",
          name: `${tier.plan.name} (Monthly)`,
          price: (tier.monthly.price_cents / 100).toFixed(2),
          priceCurrency: "USD",
          availability: "https://schema.org/OnlineOnly",
          url: `https://shipsprint.site/signup?plan=${tier.monthly.id}`,
        });
      }
      if (tier.yearly) {
        items.push({
          "@type": "Offer",
          name: `${tier.plan.name} (Yearly)`,
          price: (tier.yearly.price_cents / 100).toFixed(2),
          priceCurrency: "USD",
          availability: "https://schema.org/OnlineOnly",
          url: `https://shipsprint.site/signup?plan=${tier.yearly.id}`,
        });
      }
      return items;
    }),
  ];
}
