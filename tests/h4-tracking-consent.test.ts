import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  CONSENT_COOKIE,
  CONSENT_MAX_AGE_SECONDS,
  hasAnalyticsConsent,
  isMarketingHost,
  isMarketingPath,
  parseConsent,
  shouldTrackAnalytics,
} from "@/lib/consent";
import { buildCsp } from "@/lib/csp";

/**
 * H4 regression guard — third-party analytics (GTM + Minilytics) must be
 * consent-gated and scoped to the marketing surface only.
 *
 * The audit found the trackers loading on EVERY page (marketing, dashboard,
 * auth, and all customer sites) before any consent, with the Minilytics
 * `identify` call shipping email/name to a third-party worker, while the
 * privacy policy falsely claimed "No Third-Party Cookies".
 *
 * The decision logic lives in lib/consent.ts (pure, tested here); the wiring
 * is asserted against the component/layout source so the guarantee cannot be
 * silently dropped.
 */

const ROOT = process.cwd();
const read = (path: string) => readFileSync(join(ROOT, path), "utf8");
const ROOT_DOMAIN = "shipsprint.site";

describe("H4 — parseConsent()", () => {
  it("reads a granted choice", () => {
    expect(parseConsent(`${CONSENT_COOKIE}=granted`)).toBe("granted");
    expect(parseConsent(`a=1; ${CONSENT_COOKIE}=granted; b=2`)).toBe("granted");
  });

  it("reads a denied choice", () => {
    expect(parseConsent(`${CONSENT_COOKIE}=denied`)).toBe("denied");
  });

  it("returns null when no decision is recorded (default: no tracking)", () => {
    expect(parseConsent("")).toBeNull();
    expect(parseConsent(null)).toBeNull();
    expect(parseConsent(undefined)).toBeNull();
    expect(parseConsent("other=1")).toBeNull();
  });

  it("returns null for an unrecognised value", () => {
    expect(parseConsent(`${CONSENT_COOKIE}=maybe`)).toBeNull();
    expect(parseConsent(`${CONSENT_COOKIE}=`)).toBeNull();
  });

  it("does not match a cookie that merely shares a prefix", () => {
    expect(parseConsent(`${CONSENT_COOKIE}_x=granted`)).toBeNull();
  });
});

describe("H4 — hasAnalyticsConsent()", () => {
  it("is true only for an explicit grant", () => {
    expect(hasAnalyticsConsent(`${CONSENT_COOKIE}=granted`)).toBe(true);
    expect(hasAnalyticsConsent(`${CONSENT_COOKIE}=denied`)).toBe(false);
    expect(hasAnalyticsConsent("")).toBe(false);
  });
});

describe("H4 — isMarketingPath()", () => {
  it("accepts the homepage and legal pages", () => {
    for (const p of ["/", "/privacy", "/terms", "/imprint"]) {
      expect(isMarketingPath(p)).toBe(true);
    }
  });

  it("normalizes a trailing slash", () => {
    expect(isMarketingPath("/privacy/")).toBe(true);
    expect(isMarketingPath("/")).toBe(true);
  });

  it("rejects the dashboard, auth, and customer-site paths", () => {
    for (const p of [
      "/dashboard",
      "/dashboard/analytics",
      "/login",
      "/signup",
      "/reset-password",
      "/site/botch",
      "/site/custom:myapp.com/privacy",
    ]) {
      expect(isMarketingPath(p), p).toBe(false);
    }
  });

  it("rejects null/empty", () => {
    expect(isMarketingPath(null)).toBe(false);
    expect(isMarketingPath(undefined)).toBe(false);
    expect(isMarketingPath("")).toBe(false);
  });
});

describe("H4 — isMarketingHost()", () => {
  it("accepts the root domain, www, and loopback", () => {
    expect(isMarketingHost("shipsprint.site", ROOT_DOMAIN)).toBe(true);
    expect(isMarketingHost("www.shipsprint.site", ROOT_DOMAIN)).toBe(true);
    expect(isMarketingHost("localhost", ROOT_DOMAIN)).toBe(true);
    expect(isMarketingHost("127.0.0.1", ROOT_DOMAIN)).toBe(true);
    expect(isMarketingHost("localhost:3000", ROOT_DOMAIN)).toBe(true);
  });

  it("rejects customer subdomains and custom domains", () => {
    expect(isMarketingHost("botch.shipsprint.site", ROOT_DOMAIN)).toBe(false);
    expect(isMarketingHost("myapp.com", ROOT_DOMAIN)).toBe(false);
    expect(isMarketingHost("app.example.com", ROOT_DOMAIN)).toBe(false);
  });

  it("is case-insensitive and strips the port", () => {
    expect(isMarketingHost("ShipSprint.Site", ROOT_DOMAIN)).toBe(true);
    expect(isMarketingHost("shipsprint.site:443", ROOT_DOMAIN)).toBe(true);
  });

  it("fails closed when the root domain is unknown", () => {
    expect(isMarketingHost("shipsprint.site", null)).toBe(false);
    expect(isMarketingHost("anything.com", "")).toBe(false);
  });
});

describe("H4 — shouldTrackAnalytics() is the single fail-closed gate", () => {
  const base = {
    hostname: "shipsprint.site",
    pathname: "/",
    rootDomain: ROOT_DOMAIN,
    cookie: `${CONSENT_COOKIE}=granted`,
  };

  it("tracks only when consent + marketing host + marketing path all hold", () => {
    expect(shouldTrackAnalytics(base)).toBe(true);
  });

  it("does NOT track without consent", () => {
    expect(shouldTrackAnalytics({ ...base, cookie: "" })).toBe(false);
    expect(
      shouldTrackAnalytics({ ...base, cookie: `${CONSENT_COOKIE}=denied` })
    ).toBe(false);
  });

  it("does NOT track on a customer host even with consent", () => {
    expect(
      shouldTrackAnalytics({ ...base, hostname: "botch.shipsprint.site" })
    ).toBe(false);
    expect(
      shouldTrackAnalytics({ ...base, hostname: "myapp.com" })
    ).toBe(false);
  });

  it("does NOT track on the dashboard/auth even with consent", () => {
    expect(shouldTrackAnalytics({ ...base, pathname: "/dashboard" })).toBe(
      false
    );
    expect(shouldTrackAnalytics({ ...base, pathname: "/login" })).toBe(false);
  });

  it("the consent cookie is first-party, stores no PII, and has a bounded TTL", () => {
    expect(CONSENT_COOKIE).toBe("shipsprint_consent");
    expect(CONSENT_MAX_AGE_SECONDS).toBeGreaterThan(0);
    expect(CONSENT_MAX_AGE_SECONDS).toBeLessThanOrEqual(60 * 60 * 24 * 365);
  });
});

describe("H4 — the app no longer loads trackers unconditionally", () => {
  const layout = read("app/layout.tsx");

  it("root layout does not contain GTM/Minilytics script tags", () => {
    expect(layout).not.toMatch(/googletagmanager\.com/);
    expect(layout).not.toMatch(/minilytics/);
    expect(layout).not.toMatch(/dataLayer/);
    expect(layout).not.toMatch(/<Script/);
  });

  it("root layout mounts the consent-gated component", () => {
    expect(layout).toMatch(/AnalyticsConsent/);
  });
});

describe("H4 — the analytics loader is consent-gated and scoped", () => {
  const src = read("components/analytics/analytics-consent.tsx");

  it("consults shouldTrackAnalytics before rendering any script", () => {
    expect(src).toMatch(/shouldTrackAnalytics/);
    expect(src).toMatch(/track\s*&&/);
  });

  it("shows the consent banner only on the marketing surface", () => {
    expect(src).toMatch(/onMarketingSurface/);
    expect(src).toMatch(/consent === null/);
  });

  it("writes the consent cookie on a choice", () => {
    expect(src).toMatch(/writeConsent/);
    expect(src).toMatch(/CONSENT_COOKIE/);
  });

  it("does not send email/name to Minilytics (no identify PII)", () => {
    // No Minilytics identify call, and no `email:`/`name:` object properties
    // (the old code shipped `identify({ user_id, email, name })`). `hostname:`
    // is fine and must not trip this.
    expect(src).not.toMatch(/identify/);
    expect(src).not.toMatch(/\bemail:\s/);
    expect(src).not.toMatch(/\bname:\s/);
  });
});

describe("H4 — no PII identify calls remain anywhere", () => {
  it("login page does not call window.minilytics identify", () => {
    expect(read("app/(auth)/login/page.tsx")).not.toMatch(/minilytics/);
  });

  it("signup page does not call window.minilytics identify/goal", () => {
    expect(read("app/(auth)/signup/page.tsx")).not.toMatch(/minilytics/);
  });

  it("billing view does not read minilytics attribution", () => {
    expect(read("components/billing/billing-view.tsx")).not.toMatch(
      /minilytics|ml_visitor_id|ml_session_id/
    );
  });

  it("checkout route does not forward ml_vid/ml_sid", () => {
    const src = read("app/api/billing/checkout/route.ts");
    expect(src).not.toMatch(/ml_vid|ml_sid|ml_visitor_id|ml_session_id/);
  });

  it("checkout schema has no ml_* fields", () => {
    expect(read("lib/validation.ts")).not.toMatch(
      /ml_visitor_id|ml_session_id/
    );
  });
});

describe("H4 — customer sites cannot load ShipSprint trackers (CSP)", () => {
  it("the customer CSP does not allow GTM/Minilytics/Google Analytics", () => {
    const csp = buildCsp("customer", { nonce: "test-nonce" });
    expect(csp).toContain("script-src");
    expect(csp).toContain("'nonce-test-nonce'");
    expect(csp).not.toMatch(/googletagmanager/);
    expect(csp).not.toMatch(/google-analytics/);
    expect(csp).not.toMatch(/minilytics/);
    expect(csp).toMatch(/connect-src 'self';/);
  });

  it("AnalyticsConsent wires the request nonce to external scripts without inline script bodies", () => {
    const consentSrc = read("components/analytics/analytics-consent.tsx");
    expect(consentSrc).toContain("nonce={nonce}");
    expect(consentSrc).not.toContain('id="gtm-data-layer"');
  });
});

describe("H4 — privacy policy matches reality", () => {
  const src = read("app/privacy/page.tsx");

  it("lists Google and Minilytics as sub-processors", () => {
    expect(src).toMatch(/Google Tag Manager/);
    expect(src).toMatch(/Minilytics/);
  });

  it("no longer claims there are no third-party cookies at all", () => {
    // The old blanket claim is replaced by a scoped, accurate description.
    expect(src).not.toMatch(/No Third-Party Cookies:/);
  });

  it("describes the consent gate", () => {
    expect(src).toMatch(/consent/i);
    expect(src).toMatch(/shipsprint_consent/);
  });
});