import { afterEach, describe, it, expect, vi } from "vitest";
import {
  appOrigin,
  canonicalOrigin,
  postSignupDestination,
  safeRedirectPath,
  sessionCookieDomain,
  normalizeHostname,
} from "@/lib/redirect";

/**
 * Open-redirect regression tests.
 *
 * `new URL("https://evil.com", "https://app.example.com/login")` returns
 * `https://evil.com` — an absolute URL in the second argument wins. The auth
 * callback fed an unvalidated `?next=` straight into that, so a crafted
 * confirmation link redirected the user to an attacker site immediately after
 * clicking a link from a trusted-looking email. These cases are the payloads
 * that matter.
 */
describe("safeRedirectPath", () => {
  it("allows ordinary same-origin paths", () => {
    expect(safeRedirectPath("/dashboard")).toBe("/dashboard");
    expect(safeRedirectPath("/dashboard/editor/abc")).toBe(
      "/dashboard/editor/abc"
    );
    expect(safeRedirectPath("/dashboard?tab=analytics")).toBe(
      "/dashboard?tab=analytics"
    );
    expect(safeRedirectPath("/dashboard#section")).toBe("/dashboard#section");
  });

  it("rejects absolute URLs", () => {
    expect(safeRedirectPath("https://evil.com")).toBe("/dashboard");
    expect(safeRedirectPath("http://evil.com")).toBe("/dashboard");
    expect(safeRedirectPath("HTTPS://EVIL.COM")).toBe("/dashboard");
  });

  it("rejects protocol-relative URLs", () => {
    // A browser treats //evil.com as an absolute URL.
    expect(safeRedirectPath("//evil.com")).toBe("/dashboard");
    expect(safeRedirectPath("//evil.com/path")).toBe("/dashboard");
  });

  it("rejects backslash-smuggled authority", () => {
    // /\evil.com and \evil.com are normalised to //evil.com by browsers.
    expect(safeRedirectPath("/\\evil.com")).toBe("/dashboard");
    expect(safeRedirectPath("\\evil.com")).toBe("/dashboard");
    expect(safeRedirectPath("/path\\..\\..")).toBe("/dashboard");
  });

  it("rejects javascript and data URIs", () => {
    expect(safeRedirectPath("javascript:alert(1)")).toBe("/dashboard");
    expect(safeRedirectPath("JavaScript:alert(1)")).toBe("/dashboard");
    expect(safeRedirectPath("  javascript:alert(1)")).toBe("/dashboard");
    expect(safeRedirectPath("data:text/html,<script>alert(1)</script>")).toBe(
      "/dashboard"
    );
  });

  it("rejects percent-encoded escapes", () => {
    expect(safeRedirectPath("%2F%2Fevil.com")).toBe("/dashboard");
    expect(safeRedirectPath("%2f%2fevil.com")).toBe("/dashboard");
    expect(safeRedirectPath("%5C%5Cevil.com")).toBe("/dashboard");
  });

  it("rejects other schemes", () => {
    expect(safeRedirectPath("vbscript:msgbox(1)")).toBe("/dashboard");
    expect(safeRedirectPath("file:///etc/passwd")).toBe("/dashboard");
  });

  it("falls back for empty, null and non-path input", () => {
    expect(safeRedirectPath(null)).toBe("/dashboard");
    expect(safeRedirectPath(undefined)).toBe("/dashboard");
    expect(safeRedirectPath("")).toBe("/dashboard");
    expect(safeRedirectPath("   ")).toBe("/dashboard");
    expect(safeRedirectPath("dashboard")).toBe("/dashboard");
  });

  it("honours a custom fallback", () => {
    expect(safeRedirectPath("https://evil.com", "/login")).toBe("/login");
  });
});

/**
 * C4 — control-character smuggling.
 *
 * The WHATWG URL parser strips ASCII tab, LF and CR from anywhere in the URL.
 * `trim()` only removes leading/trailing whitespace, so an *interior* tab
 * survived the old checks and turned "/\t/evil.com" into "//evil.com" — a
 * protocol-relative redirect to an attacker host after a trusted email
 * confirmation. These cases lock the fix.
 */
describe("safeRedirectPath — control-character smuggling (C4)", () => {
  it("rejects literal tab, newline and carriage return inside the path", () => {
    expect(safeRedirectPath("/\t/evil.com")).toBe("/dashboard");
    expect(safeRedirectPath("/\n/evil.com")).toBe("/dashboard");
    expect(safeRedirectPath("/\r/evil.com")).toBe("/dashboard");
    expect(safeRedirectPath("/\t/evil.com/path")).toBe("/dashboard");
    expect(safeRedirectPath("/dashboard\t/..")).toBe("/dashboard");
    expect(safeRedirectPath("/\t\\evil.com")).toBe("/dashboard");
  });

  it("rejects other C0 controls and DEL", () => {
    expect(safeRedirectPath("/\u0000/evil.com")).toBe("/dashboard");
    expect(safeRedirectPath("/\u000b/evil.com")).toBe("/dashboard");
    expect(safeRedirectPath("/\u000c/evil.com")).toBe("/dashboard");
    expect(safeRedirectPath("/\u007f/evil.com")).toBe("/dashboard");
  });

  it("rejects percent-encoded separators and controls in the path", () => {
    expect(safeRedirectPath("/%2f%2fevil.com")).toBe("/dashboard");
    expect(safeRedirectPath("/%5c%5cevil.com")).toBe("/dashboard");
    expect(safeRedirectPath("/%09/evil.com")).toBe("/dashboard");
    expect(safeRedirectPath("/%0d%0a/evil.com")).toBe("/dashboard");
  });

  it("still allows encoded values in the query string", () => {
    expect(safeRedirectPath("/dashboard?next=%2Ffoo")).toBe(
      "/dashboard?next=%2Ffoo",
    );
    expect(safeRedirectPath("/dashboard?x=%0A")).toBe("/dashboard?x=%0A");
  });

  it("resolves every payload to the same origin", () => {
    const origin = "https://shipsprint.site";
    const payloads = [
      "/\t/evil.com",
      "/\n/evil.com",
      "/\r/evil.com",
      "/\t\\evil.com",
      "/%2f%2fevil.com",
      "/%09/evil.com",
    ];
    for (const payload of payloads) {
      const safe = safeRedirectPath(payload);
      expect(new URL(safe, origin).origin, `payload: ${JSON.stringify(payload)}`).toBe(
        origin,
      );
    }
  });

  it("keeps ordinary paths working", () => {
    expect(safeRedirectPath("/dashboard/editor/abc?x=1#y")).toBe(
      "/dashboard/editor/abc?x=1#y",
    );
    expect(safeRedirectPath("/dashboard?tab=analytics")).toBe(
      "/dashboard?tab=analytics",
    );
    expect(safeRedirectPath("/dashboard/billing?upgrade=pro_yearly")).toBe(
      "/dashboard/billing?upgrade=pro_yearly",
    );
  });

  it("rejects leading whitespace before a protocol-relative URL", () => {
    // trim() removes the leading tab, leaving //evil.com, which is rejected.
    expect(safeRedirectPath("\t//evil.com")).toBe("/dashboard");
    expect(safeRedirectPath("\n//evil.com")).toBe("/dashboard");
  });

  it("rejects encoded traversal in the path", () => {
    expect(safeRedirectPath("/..%2f..%2fevil.com")).toBe("/dashboard");
    expect(safeRedirectPath("/%2e%2e%2f%2e%2e%2fevil.com")).toBe("/dashboard");
  });

  it("survives double-encoding without becoming an authority", () => {
    const safe = safeRedirectPath("/%252f%252fevil.com");
    expect(new URL(safe, "https://shipsprint.site").origin).toBe(
      "https://shipsprint.site",
    );
  });

  it("layers with the login page: an encoded payload in ?next= is re-checked", () => {
    // The proxy may place an encoded payload in the query; the login page then
    // runs safeRedirectPath on the decoded value and must reject it.
    const outer = safeRedirectPath("/dashboard?next=%2F%09%2Fevil.com");
    expect(outer).toBe("/dashboard?next=%2F%09%2Fevil.com");
    const inner = safeRedirectPath(
      new URLSearchParams(outer.split("?")[1] ?? "").get("next"),
    );
    expect(inner).toBe("/dashboard");
  });
});

describe("normalizeHostname", () => {
  it("accepts and lowercases valid domains", () => {
    expect(normalizeHostname("MyApp.com")).toBe("myapp.com");
    expect(normalizeHostname("  myapp.co.uk  ")).toBe("myapp.co.uk");
    expect(normalizeHostname("a-b.example.com")).toBe("a-b.example.com");
  });

  it("reduces a pasted URL to its hostname", () => {
    expect(normalizeHostname("https://myapp.com/path?q=1")).toBe("myapp.com");
    expect(normalizeHostname("http://www.myapp.com/")).toBe("www.myapp.com");
  });

  it("strips port, userinfo and trailing dot", () => {
    expect(normalizeHostname("myapp.com:8080")).toBe("myapp.com");
    expect(normalizeHostname("user@myapp.com")).toBe("myapp.com");
    expect(normalizeHostname("myapp.com.")).toBeNull();
  });

  it("rejects malformed input", () => {
    expect(normalizeHostname("")).toBeNull();
    expect(normalizeHostname("localhost")).toBeNull();
    expect(normalizeHostname("nodot")).toBeNull();
    expect(normalizeHostname("-bad.com")).toBeNull();
    expect(normalizeHostname("bad-.com")).toBeNull();
    expect(normalizeHostname("bad..com")).toBeNull();
    expect(normalizeHostname(".leading.com")).toBeNull();
    expect(normalizeHostname(`${"a".repeat(300)}.com`)).toBeNull();
  });

  it("rejects schemes that are not http(s)", () => {
    expect(normalizeHostname("javascript:alert(1)")).toBeNull();
  });
});

/**
 * Regression tests for the post-OAuth redirect.
 *
 * A Google sign-up completed and then landed on `https://0.0.0.0:3000/dashboard`.
 * The callback built the redirect from `request.url`, and the Next.js standalone
 * server reconstructs that origin from its own HOSTNAME and PORT — which the
 * Dockerfile pins to 0.0.0.0 — rather than from the public host Caddy served.
 * The protocol was already correct because it came from X-Forwarded-Proto, which
 * is what made the broken host look arbitrary.
 *
 * Observed directly against production:
 *   GET /auth/callback  ->  307  location: https://0.0.0.0:3000/login?error=...
 */
describe("canonicalOrigin", () => {
  const original = process.env.NEXT_PUBLIC_APP_URL;

  afterEach(() => {
    if (original === undefined) delete process.env.NEXT_PUBLIC_APP_URL;
    else process.env.NEXT_PUBLIC_APP_URL = original;
  });

  it("prefers the configured app url over the container origin", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://shipsprint.site";
    expect(canonicalOrigin("https://0.0.0.0:3000")).toBe("https://shipsprint.site");
  });

  it("keeps an explicit port from the configured value", () => {
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    expect(canonicalOrigin("http://127.0.0.1:3000")).toBe("http://localhost:3000");
  });

  it("strips any path, query, or trailing slash from the configured value", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://shipsprint.site/dashboard?x=1";
    expect(canonicalOrigin("https://0.0.0.0:3000")).toBe("https://shipsprint.site");
  });

  it("falls back to the request origin when unset", () => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    expect(canonicalOrigin("https://0.0.0.0:3000")).toBe("https://0.0.0.0:3000");
  });

  it("falls back when the configured value is blank", () => {
    process.env.NEXT_PUBLIC_APP_URL = "   ";
    expect(canonicalOrigin("https://shipsprint.site")).toBe("https://shipsprint.site");
  });

  it("falls back when the configured value is not a url", () => {
    process.env.NEXT_PUBLIC_APP_URL = "shipsprint.site";
    expect(canonicalOrigin("https://shipsprint.site")).toBe("https://shipsprint.site");
  });

  it("ignores a configured value with a non-http scheme", () => {
    // Must not become a javascript: or data: redirect target.
    process.env.NEXT_PUBLIC_APP_URL = "javascript:alert(1)";
    expect(canonicalOrigin("https://shipsprint.site")).toBe("https://shipsprint.site");
  });

  it("never returns a value carrying a path or authority", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://shipsprint.site/evil?next=https://evil.com";
    expect(canonicalOrigin("https://0.0.0.0:3000")).toBe("https://shipsprint.site");
  });

  it("does not throw on a wholly unusable request origin", () => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    expect(() => canonicalOrigin("not a url")).not.toThrow();
  });
});

/**
 * appOrigin / sessionCookieDomain — the helpers that keep customer-host links
 * and the shared session working across the apex and its subdomains.
 */
describe("appOrigin", () => {
  const originalApp = process.env.NEXT_PUBLIC_APP_URL;
  const originalRoot = process.env.NEXT_PUBLIC_ROOT_DOMAIN;

  afterEach(() => {
    vi.unstubAllGlobals();
    if (originalApp === undefined) delete process.env.NEXT_PUBLIC_APP_URL;
    else process.env.NEXT_PUBLIC_APP_URL = originalApp;
    if (originalRoot === undefined) delete process.env.NEXT_PUBLIC_ROOT_DOMAIN;
    else process.env.NEXT_PUBLIC_ROOT_DOMAIN = originalRoot;
  });

  it("returns the configured app url origin", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://shipsprint.site";
    expect(appOrigin()).toBe("https://shipsprint.site");
  });

  it("strips any path, port, or trailing slash from the configured value", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://shipsprint.site/dashboard/";
    expect(appOrigin()).toBe("https://shipsprint.site");
  });

  it("falls back to the https root domain when APP_URL is unset", () => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    process.env.NEXT_PUBLIC_ROOT_DOMAIN = "shipsprint.site";
    expect(appOrigin()).toBe("https://shipsprint.site");
  });

  it("returns a localhost origin for loopback dev", () => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    delete process.env.NEXT_PUBLIC_ROOT_DOMAIN;
    expect(appOrigin()).toBe("http://localhost:3000");
  });

  it("ignores a non-http scheme in the configured value", () => {
    process.env.NEXT_PUBLIC_APP_URL = "javascript:alert(1)";
    process.env.NEXT_PUBLIC_ROOT_DOMAIN = "shipsprint.site";
    expect(appOrigin()).toBe("https://shipsprint.site");
  });

  it("uses browser loopback origin (e.g. localhost:3001) instead of hardcoded :3000", () => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    delete process.env.NEXT_PUBLIC_ROOT_DOMAIN;
    vi.stubGlobal("window", { location: { origin: "http://localhost:3001" } });
    expect(appOrigin()).toBe("http://localhost:3001");
  });

  it("uses browser loopback origin even when NEXT_PUBLIC_APP_URL is pinned", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://shipsprint.site";
    vi.stubGlobal("window", { location: { origin: "http://localhost:3001" } });
    expect(appOrigin()).toBe("http://localhost:3001");
  });

  it("uses staging browser origin when NEXT_PUBLIC_APP_URL and ROOT_DOMAIN are unset", () => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    delete process.env.NEXT_PUBLIC_ROOT_DOMAIN;
    vi.stubGlobal("window", { location: { origin: "https://staging.example.com" } });
    expect(appOrigin()).toBe("https://staging.example.com");
  });

  it("keeps canonical NEXT_PUBLIC_APP_URL when on a customer subdomain", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://shipsprint.site";
    vi.stubGlobal("window", { location: { origin: "https://myapp.shipsprint.site" } });
    expect(appOrigin()).toBe("https://shipsprint.site");
  });
});

describe("sessionCookieDomain", () => {
  const originalRoot = process.env.ROOT_DOMAIN;
  const originalPub = process.env.NEXT_PUBLIC_ROOT_DOMAIN;

  afterEach(() => {
    if (originalRoot === undefined) delete process.env.ROOT_DOMAIN;
    else process.env.ROOT_DOMAIN = originalRoot;
    if (originalPub === undefined) delete process.env.NEXT_PUBLIC_ROOT_DOMAIN;
    else process.env.NEXT_PUBLIC_ROOT_DOMAIN = originalPub;
  });

  it("returns the registered root domain for a real host", () => {
    process.env.ROOT_DOMAIN = "shipsprint.site";
    expect(sessionCookieDomain()).toBe("shipsprint.site");
  });

  it("strips a port and trailing dot", () => {
    process.env.ROOT_DOMAIN = "shipsprint.site:443";
    expect(sessionCookieDomain()).toBe("shipsprint.site");
    process.env.ROOT_DOMAIN = "shipsprint.site.";
    expect(sessionCookieDomain()).toBe("shipsprint.site");
  });

  it("returns undefined for loopback localhost (no Domain attribute)", () => {
    delete process.env.ROOT_DOMAIN;
    process.env.NEXT_PUBLIC_ROOT_DOMAIN = "localhost:3000";
    expect(sessionCookieDomain()).toBeUndefined();
  });

  it("returns undefined for an IP address", () => {
    process.env.ROOT_DOMAIN = "127.0.0.1";
    expect(sessionCookieDomain()).toBeUndefined();
  });

  it("returns undefined when nothing is configured", () => {
    delete process.env.ROOT_DOMAIN;
    delete process.env.NEXT_PUBLIC_ROOT_DOMAIN;
    expect(sessionCookieDomain()).toBeUndefined();
  });
});

/**
 * The signup destination is shared between the signup form and the proxy's
 * authed-/signup redirect. Both must agree, or a visitor who picks a template
 * and is bounced off /signup loses that choice silently.
 */
describe("postSignupDestination", () => {
  const params = (query: string) => new URLSearchParams(query);

  it("lands on the dashboard when nothing was chosen", () => {
    expect(postSignupDestination(params(""))).toBe("/dashboard");
    expect(postSignupDestination(params("utm_source=tw"))).toBe("/dashboard");
  });

  it("carries a chosen template into the create flow", () => {
    expect(postSignupDestination(params("template=ios-swift"))).toBe(
      "/dashboard?template=ios-swift"
    );
  });

  it("carries a chosen plan into billing", () => {
    expect(postSignupDestination(params("plan=pro_monthly"))).toBe(
      "/dashboard/billing?upgrade=pro_monthly"
    );
    expect(postSignupDestination(params("plan=basic_yearly"))).toBe(
      "/dashboard/billing?upgrade=basic_yearly"
    );
  });

  it("carries plan and template together", () => {
    expect(
      postSignupDestination(params("plan=pro_yearly&template=saas-dev"))
    ).toBe("/dashboard/billing?upgrade=pro_yearly&template=saas-dev");
  });

  it("ignores an unknown plan instead of trusting it", () => {
    expect(postSignupDestination(params("plan=bogus"))).toBe("/dashboard");
    expect(postSignupDestination(params("plan=https://evil.com"))).toBe(
      "/dashboard"
    );
    expect(postSignupDestination(params("plan=bogus&template=ios-swift"))).toBe(
      "/dashboard?template=ios-swift"
    );
  });

  it("percent-encodes the template so it cannot escape the query", () => {
    expect(
      postSignupDestination(params("template=" + encodeURIComponent("a&b=c")))
    ).toBe("/dashboard?template=a%26b%3Dc");
  });
});
