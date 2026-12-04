import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  RECOVERY_COOKIE,
  hasRecoveryMarker,
  parseRecoverySignal,
} from "@/lib/recovery";

/**
 * H9/H10 regression guard — the reset-password page must only unlock for a
 * genuine recovery link, and recovery links must work in every format Supabase
 * can send (PKCE code, legacy token_hash, implicit fragment).
 */

const ROOT = process.cwd();
const read = (path: string) => readFileSync(join(ROOT, path), "utf8");

describe("H9/H10 — parseRecoverySignal()", () => {
  it("recognises a legacy token_hash recovery link", () => {
    expect(
      parseRecoverySignal("?token_hash=abc123&type=recovery", ""),
    ).toEqual({ kind: "token_hash", tokenHash: "abc123" });
  });

  it("ignores token_hash without type=recovery", () => {
    expect(parseRecoverySignal("?token_hash=abc123", "")).toEqual({
      kind: "none",
    });
    expect(parseRecoverySignal("?token_hash=abc123&type=email", "")).toEqual({
      kind: "none",
    });
  });

  it("recognises implicit tokens in the fragment", () => {
    expect(
      parseRecoverySignal(
        "",
        "#access_token=at&refresh_token=rt&type=recovery",
      ),
    ).toEqual({ kind: "implicit", accessToken: "at", refreshToken: "rt" });
  });

  it("requires type=recovery for implicit tokens", () => {
    expect(
      parseRecoverySignal("", "#access_token=at&refresh_token=rt"),
    ).toEqual({ kind: "none" });
  });

  it("recognises a PKCE code", () => {
    expect(parseRecoverySignal("?code=abc", "")).toEqual({ kind: "pkce" });
  });

  it("returns none for a plain URL (direct visit)", () => {
    expect(parseRecoverySignal("", "")).toEqual({ kind: "none" });
    expect(parseRecoverySignal("?next=/dashboard", "")).toEqual({
      kind: "none",
    });
  });

  it("does not throw on malformed percent sequences", () => {
    expect(() => parseRecoverySignal("?token_hash=%&type=recovery", "")).not.toThrow();
    expect(() => parseRecoverySignal("", "#type=recovery&access_token=%")).not.toThrow();
  });
});

describe("H9 — recovery marker cookie", () => {
  it("detects the marker among other cookies", () => {
    expect(hasRecoveryMarker(`a=1; ${RECOVERY_COOKIE}=1; b=2`)).toBe(true);
    expect(hasRecoveryMarker(`${RECOVERY_COOKIE}=1`)).toBe(true);
  });

  it("does not match a different cookie prefix", () => {
    expect(hasRecoveryMarker(`${RECOVERY_COOKIE}_other=1`)).toBe(false);
    expect(hasRecoveryMarker("")).toBe(false);
  });
});

describe("H9 — reset page gates on a recovery signal, not any session", () => {
  const src = read("app/(auth)/reset-password/page.tsx");

  it("listens for PASSWORD_RECOVERY", () => {
    expect(src).toMatch(/onAuthStateChange/);
    expect(src).toMatch(/PASSWORD_RECOVERY/);
  });

  it("verifies token_hash and implicit links", () => {
    expect(src).toMatch(/verifyOtp\(/);
    expect(src).toMatch(/type:\s*"recovery"/);
    expect(src).toMatch(/setSession\(/);
  });

  it("requires the server marker when there is no recovery signal", () => {
    expect(src).toMatch(/hasRecoveryMarker\(document\.cookie\)/);
    expect(src).toMatch(/settle\(false\)/);
  });

  it("clears the marker after a successful update", () => {
    expect(src).toMatch(/clearRecoveryMarker\(\)/);
  });

  it("no longer unlocks the form just because a session exists", () => {
    expect(src).not.toMatch(/if\s*\(!session\)\s*\{\s*setSessionValid\(false\)/);
  });
});

describe("H10 — recovery callback handles both flows and marks recovery", () => {
  const src = read("app/(auth)/auth/callback/route.ts");

  it("exchanges PKCE codes and reads the redirect type", () => {
    expect(src).toMatch(/exchangeCodeForSession\(/);
    expect(src).toMatch(/flowId/);
    expect(src).toMatch(/redirectType/);
  });

  it("verifies legacy token_hash recovery links", () => {
    expect(src).toMatch(/tokenHash/);
    expect(src).toMatch(/verifyOtp\(/);
    expect(src).toMatch(/type:\s*"recovery"/);
  });

  it("sets the recovery marker cookie with a short TTL", () => {
    expect(src).toMatch(/RECOVERY_COOKIE/);
    expect(src).toMatch(/maxAge:\s*RECOVERY_MARKER_TTL_SECONDS/);
    expect(src).toMatch(/sameSite:\s*"lax"/);
  });

  it("uses the canonical origin", () => {
    expect(src).toMatch(/canonicalOrigin\(requestUrl\.origin\)/);
  });
});

describe("H10 — auth redirects use the canonical origin", () => {
  for (const page of [
    "app/(auth)/forgot-password/page.tsx",
    "app/(auth)/login/page.tsx",
    "app/(auth)/signup/page.tsx",
  ]) {
    it(`${page} uses appOrigin(), not window.location.origin`, () => {
      const src = read(page);
      expect(src).toMatch(/appOrigin\(\)/);
      expect(src).not.toMatch(/window\.location\.origin/);
    });
  }

  it("forgot-password marks the redirect as a recovery flow", () => {
    expect(read("app/(auth)/forgot-password/page.tsx")).toMatch(
      /next=\/reset-password&type=recovery/,
    );
  });
});
