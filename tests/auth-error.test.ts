import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { formatAuthRequestError, loginErrorMessage } from "@/lib/auth-error";

/**
 * H11 regression guard — the login page must not double-decode `?error=`.
 *
 * `useSearchParams().get("error")` already decodes once; a second
 * `decodeURIComponent` threw `URIError: URI malformed` for `?error=%` and
 * white-screened the login page.
 */

describe("H11 — loginErrorMessage()", () => {
  it("returns null when there is no error", () => {
    expect(loginErrorMessage(null)).toBeNull();
    expect(loginErrorMessage(undefined)).toBeNull();
    expect(loginErrorMessage("")).toBeNull();
  });

  it("does not throw on malformed percent sequences (already decoded once)", () => {
    for (const raw of ["%", "%%", "%E0%A4%A", "%ZZ", "100%", "%2"]) {
      expect(() => loginErrorMessage(raw)).not.toThrow();
      expect(loginErrorMessage(raw)).toBe(raw);
    }
  });

  it("does not decode a second time", () => {
    // URLSearchParams would already have turned %2520 into %20 before this
    // helper runs; the helper must leave it alone rather than yielding " ".
    expect(loginErrorMessage("%20evil")).toBe("%20evil");
    expect(loginErrorMessage("%2520evil")).toBe("%2520evil");
  });

  it("maps auth_callback_failed to the friendly message", () => {
    expect(loginErrorMessage("auth_callback_failed")).toBe(
      "Authentication callback failed. Please try again.",
    );
  });

  it("passes normal messages through", () => {
    expect(loginErrorMessage("Invalid login credentials")).toBe(
      "Invalid login credentials",
    );
  });

  it("strips control characters and caps the reflected value", () => {
    expect(loginErrorMessage("a\nb\tc")).toBe("abc");
    expect(loginErrorMessage("x".repeat(500))).toHaveLength(200);
  });

  it("returns null for whitespace-only input", () => {
    expect(loginErrorMessage("   ")).toBeNull();
  });
});

describe("H11 — login page uses the safe helper", () => {
  const src = readFileSync(
    join(process.cwd(), "app/(auth)/login/page.tsx"),
    "utf8",
  );

  it("no longer calls decodeURIComponent", () => {
    expect(src).not.toMatch(/decodeURIComponent/);
  });

  it("initialises the error state through loginErrorMessage", () => {
    expect(src).toMatch(/loginErrorMessage\(errorParam\)/);
  });
});

describe("formatAuthRequestError()", () => {
  it("maps TimeoutError and AbortError to a clear timeout message", () => {
    expect(
      formatAuthRequestError(new DOMException("The signal timed out", "TimeoutError"))
    ).toMatch(/took too long to respond/i);
    expect(
      formatAuthRequestError(new DOMException("Aborted", "AbortError"))
    ).toMatch(/took too long to respond/i);
  });

  it("maps Failed to fetch to a connection message", () => {
    expect(formatAuthRequestError(new TypeError("Failed to fetch"))).toMatch(
      /could not reach the authentication service/i
    );
  });

  it("preserves normal auth messages and falls back when empty", () => {
    expect(formatAuthRequestError(new Error("User already registered"))).toBe(
      "User already registered"
    );
    expect(formatAuthRequestError(null, "Fallback message")).toBe(
      "Fallback message"
    );
  });
});
