import { describe, it, expect, vi, beforeEach } from "vitest";

/**
 * M5a regression guard — unknown hosts are a real 404, not a soft 200.
 *
 * `app/site/[slug]` used to render a "Page Not Found" body with HTTP 200 when
 * no site resolved, so crawlers indexed soft-404s. The page must call
 * notFound() instead. This asserts the source shape because rendering the
 * route requires the full Next request context; the live behavior is verified
 * with curl against production (random subdomain -> 404).
 */

const notFoundMock = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});

vi.mock("next/navigation", () => ({
  notFound: notFoundMock,
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: vi.fn(),
}));

vi.mock("@/lib/site-lookup", () => ({
  resolvePublicSite: vi.fn(),
}));

const ROOT = process.cwd();
const { readFileSync } = await import("node:fs");
const pageSource = readFileSync(
  `${ROOT}/app/site/[slug]/page.tsx`,
  "utf8"
);

describe("M5a — unknown site is a hard 404", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("the page calls notFound() when no site resolves", () => {
    expect(pageSource).toMatch(/if \(!resolved\) \{\s*notFound\(\);/);
  });

  it("does not render a 200 'Page Not Found' body for an unknown host", () => {
    // The old soft-404 body is gone from the not-found branch.
    expect(pageSource).not.toMatch(
      /if \(!resolved\) \{\s*return \(\s*<div[^>]*Page Not Found/
    );
  });

  it("notFound is imported from next/navigation", () => {
    expect(pageSource).toMatch(/import \{ notFound \} from "next\/navigation"/);
  });
});