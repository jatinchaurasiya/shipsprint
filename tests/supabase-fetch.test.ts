import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createTimedFetch } from "@/lib/supabase/fetch";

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
  it.each([
    "lib/supabase/client.ts",
    "lib/supabase/server.ts",
    "lib/supabase/middleware.ts",
    "lib/supabase/admin.ts",
  ])("%s configures createTimedFetch", (file) => {
    expect(read(file)).toContain("createTimedFetch()");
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
