import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

vi.mock("server-only", () => ({}));

import {
  classifyCatalogueResponses,
  fetchCatalogue,
  groupTiers,
  type CatalogueQueryResult,
} from "@/lib/catalogue";
import { planForDisplay } from "@/lib/plans";
import type { Plan, Product } from "@/types/database";

/**
 * M1 regression guard — the pricing page must never silently degrade.
 *
 * The audit found that `fetchCatalogue` returned empty arrays for "env missing"
 * and "query failed", and `groupTiers` dropped any tier missing a SKU. The page
 * then cached a free-only pricing section for five minutes with no error.
 */

const ROOT = process.cwd();
const read = (path: string) => readFileSync(join(ROOT, path), "utf8");

const plan = (id: "basic" | "pro"): Plan => ({
  ...planForDisplay(id),
});

const product = (
  planId: "basic" | "pro",
  period: "monthly" | "yearly",
  price: number
): Product => ({
  id: `${planId}_${period}` as Product["id"],
  plan_id: planId,
  billing_period: period,
  name: `${planId} ${period}`,
  price_cents: price,
  dodo_product_id: `dodo-${planId}-${period}`,
  is_active: true,
  sort_order: 1,
});

const ok = <T>(data: T[]): CatalogueQueryResult<T> => ({ data, error: null });

describe("M1 — failure is not an empty catalogue", () => {
  it("returns the rows when both queries succeed", () => {
    const result = classifyCatalogueResponses(
      ok([plan("basic"), plan("pro")]),
      ok([product("basic", "monthly", 900)])
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.plans).toHaveLength(2);
      expect(result.products).toHaveLength(1);
    }
  });

  it("treats a plans query error as a failure, not an empty result", () => {
    const result = classifyCatalogueResponses(
      { data: null, error: { message: "connection refused" } },
      ok([])
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe("fetch_failed");
      expect(result.detail).toContain("connection refused");
    }
  });

  it("treats a products query error as a failure", () => {
    const result = classifyCatalogueResponses(ok([]), {
      data: null,
      error: { message: "statement timeout" },
    });
    expect(result.ok).toBe(false);
  });

  it("keeps a genuinely empty catalogue distinct from a failure", () => {
    const result = classifyCatalogueResponses(ok([]), ok([]));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.plans).toEqual([]);
      expect(result.products).toEqual([]);
    }
  });

  it("reports a missing configuration as not_configured", async () => {
    // The test environment has no NEXT_PUBLIC_SUPABASE_* values.
    const result = await fetchCatalogue();
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("not_configured");
  });
});

describe("M1 — tiers are never silently dropped", () => {
  it("returns both paid tiers when every SKU exists", () => {
    const result = groupTiers(
      [plan("basic"), plan("pro")],
      [
        product("basic", "monthly", 900),
        product("basic", "yearly", 9000),
        product("pro", "monthly", 1900),
        product("pro", "yearly", 19000),
      ],
      planForDisplay
    );
    expect(result.tiers.map((t) => t.plan.id)).toEqual(["basic", "pro"]);
    expect(result.incomplete).toEqual([]);
  });

  it("keeps a tier whose yearly SKU is missing and marks it incomplete", () => {
    const result = groupTiers(
      [],
      [product("basic", "monthly", 900), product("pro", "monthly", 1900)],
      planForDisplay
    );
    expect(result.tiers.map((t) => t.plan.id)).toEqual(["basic", "pro"]);
    expect(result.incomplete).toEqual(["basic", "pro"]);
    expect(result.tiers[0]?.monthly?.price_cents).toBe(900);
    expect(result.tiers[0]?.yearly).toBeUndefined();
  });

  it("still renders both plan cards when the catalogue is empty", () => {
    const result = groupTiers([], [], planForDisplay);
    expect(result.tiers).toHaveLength(2);
    expect(result.incomplete).toEqual(["basic", "pro"]);
    expect(result.tiers[1]?.plan.name).toBe("Pro");
  });
});

describe("M1 — the page surfaces the unavailable state", () => {
  const page = read("app/page.tsx");

  it("does not silently skip tiers in the grouper", () => {
    const catalogue = read("lib/catalogue.ts");
    expect(catalogue).not.toMatch(/if \(!monthly \|\| !yearly\) continue;/);
  });

  it("checks the result and renders an explicit unavailable notice", () => {
    expect(page).toMatch(/catalogue\.ok/);
    expect(page).toMatch(/incomplete/);
    expect(page).toMatch(/Live pricing could not be loaded/);
    expect(page).toMatch(/Price temporarily unavailable/);
  });

  it("does not render a price from a missing product", () => {
    // The price is only rendered inside the both-SKUs-present branch.
    expect(page).toMatch(
      /tier\.monthly && tier\.yearly \? \([\s\S]*?formatPrice\(tier\.monthly\.price_cents\)[\s\S]*?formatPrice\(tier\.yearly\.price_cents\)[\s\S]*?\) : \(/
    );
  });
});

describe("M1 — metrics failures are logged, not swallowed", () => {
  const metrics = read("lib/metrics.ts");

  it("inspects query errors", () => {
    expect(metrics).toMatch(/rpcError\.message/);
    expect(metrics).toMatch(/sitesRes\.error/);
    expect(metrics).toMatch(/templatesRes\.error/);
  });

  it("logs real failures at error level", () => {
    expect(metrics).toMatch(/logger\.error\("platform metrics fetch failed/);
  });
});
