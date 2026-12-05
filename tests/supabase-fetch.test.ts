import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  createTimedFetch,
  SUPABASE_FETCH_TIMEOUT_MS,
} from "@/lib/supabase/fetch";
import { FREE_PLAN } from "@/lib/plans";

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");

describe("createTimedFetch()", () => {
  it("passes through responses when fetch resolves before timeout", async () => {
    const mockResponse = new Response("ok", { status: 200 });
    const baseFetch = vi.fn<typeof fetch>().mockResolvedValue(mockResponse);
    const timedFetch = createTimedFetch(500, baseFetch);

    const res = await timedFetch("https://example.supabase.co/auth/v1/signup", {
      method: "POST",
    });

    expect(res).toBe(mockResponse);
    expect(baseFetch).toHaveBeenCalledTimes(1);
    const init = baseFetch.mock.calls[0]?.[1];
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    expect(init?.signal?.aborted).toBe(false);
  });

  it("aborts a stalled request after the configured timeout", async () => {
    const baseFetch = vi.fn<typeof fetch>(
      (_input, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(init.signal?.reason);
          });
        })
    );
    const timedFetch = createTimedFetch(25, baseFetch);

    await expect(
      timedFetch("https://example.supabase.co/auth/v1/signup")
    ).rejects.toMatchObject({ name: "TimeoutError" });
  });

  it("forwards external abort signals immediately", async () => {
    const external = new AbortController();
    const baseFetch = vi.fn<typeof fetch>(
      (_input, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(init.signal?.reason);
          });
        })
    );
    const timedFetch = createTimedFetch(5000, baseFetch);

    const promise = timedFetch("https://example.supabase.co/auth/v1/token", {
      signal: external.signal,
    });
    external.abort(new DOMException("User cancelled", "AbortError"));

    await expect(promise).rejects.toMatchObject({ name: "AbortError" });
  });
});

describe("Supabase clients wire bounded fetch timeouts", () => {
  it("uses an 8-10s default timeout", () => {
    expect(SUPABASE_FETCH_TIMEOUT_MS).toBeGreaterThanOrEqual(8_000);
    expect(SUPABASE_FETCH_TIMEOUT_MS).toBeLessThanOrEqual(10_000);
  });

  it.each([
    "lib/supabase/client.ts",
    "lib/supabase/server.ts",
    "lib/supabase/middleware.ts",
    "lib/supabase/admin.ts",
    "lib/catalogue.ts",
    "lib/metrics.ts",
  ])("%s configures createTimedFetch", (file) => {
    expect(read(file)).toContain("createTimedFetch()");
  });
});

describe("Dashboard SSR deduplicates auth/profile and runs queries concurrently", () => {
  it("lib/supabase/server.ts wraps client, user, and profile+plan in React cache()", () => {
    const src = read("lib/supabase/server.ts");
    expect(src).toMatch(/from\s+"react"/);
    expect(src).toMatch(/createClient\s*=\s*cache\(/);
    expect(src).toMatch(/getServerUser\s*=\s*cache\(/);
    expect(src).toMatch(/getProfileWithPlan\s*=\s*cache\(/);
    expect(src).toContain("extractPlan");
    expect(src).toContain("FREE_PLAN");
    expect(FREE_PLAN.id).toBe("free");
  });

  it.each([
    "app/(dashboard)/layout.tsx",
    "app/(dashboard)/dashboard/page.tsx",
    "app/(dashboard)/dashboard/analytics/page.tsx",
    "app/(dashboard)/dashboard/billing/page.tsx",
    "app/(dashboard)/dashboard/editor/[id]/page.tsx",
  ])("%s uses cached getServerUser/getProfileWithPlan/extractPlan with no duplicate auth/profile calls", (file) => {
    const src = stripComments(read(file));
    expect(src).toContain("getServerUser");
    expect(src).toContain("getProfileWithPlan");
    expect(src).toContain("extractPlan");
    expect(src).not.toMatch(/supabase\.auth\.getUser\(/);
    expect(src).not.toMatch(/\.from\(["']profiles["']\)/);
  });

  it.each([
    "app/(dashboard)/dashboard/page.tsx",
    "app/(dashboard)/dashboard/analytics/page.tsx",
    "app/(dashboard)/dashboard/billing/page.tsx",
    "app/(dashboard)/dashboard/editor/[id]/page.tsx",
  ])("%s runs independent queries concurrently with Promise.all", (file) => {
    const src = stripComments(read(file));
    expect(src).toContain("Promise.all");
  });
});

const stripComments = (src: string) =>
  src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");

describe("Auth pages avoid competing router.refresh() and premature unlock", () => {
  it("signup/page.tsx keeps loading active on redirect and omits router.refresh()", () => {
    const src = stripComments(read("app/(auth)/signup/page.tsx"));
    expect(src).not.toMatch(/router\.refresh\(\)/);
    expect(src).not.toMatch(/finally\s*\{[\s\S]*setLoading\(false\)/);
    expect(src).not.toMatch(/finally\s*\{[\s\S]*setOauthLoading\(false\)/);
  });

  it("login/page.tsx keeps loading active on redirect and omits router.refresh()", () => {
    const src = stripComments(read("app/(auth)/login/page.tsx"));
    expect(src).not.toMatch(/router\.refresh\(\)/);
    expect(src).not.toMatch(/finally\s*\{[\s\S]*setOauthLoading\(false\)/);
  });

  it("reset-password/page.tsx omits redundant router.refresh()", () => {
    const src = stripComments(read("app/(auth)/reset-password/page.tsx"));
    expect(src).not.toMatch(/router\.refresh\(\)/);
  });
});
