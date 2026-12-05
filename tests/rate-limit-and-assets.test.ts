import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type Redis from "ioredis";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  _resetRateLimitStateForTests,
  REDIS_CIRCUIT_COOLDOWN_MS,
  REDIS_TIMEOUT_MS,
  rateLimitWithClient,
} from "@/lib/rate-limit";

function readWorkspaceFile(relativePath: string): string {
  return readFileSync(resolve(process.cwd(), relativePath), "utf8");
}

function makeMockRedis(
  execImpl: () => Promise<[Error | null, unknown][] | null>
): { client: Pick<Redis, "multi">; multiSpy: ReturnType<typeof vi.fn> } {
  const multiSpy = vi.fn(() => {
    const pipeline = {
      incr: vi.fn().mockReturnThis(),
      expire: vi.fn().mockReturnThis(),
      exec: vi.fn(execImpl),
    };
    return pipeline;
  });

  return {
    client: { multi: multiSpy } as unknown as Pick<Redis, "multi">,
    multiSpy,
  };
}

describe("rateLimitWithClient timeouts and circuit breaker", () => {
  beforeEach(() => {
    _resetRateLimitStateForTests();
  });

  afterEach(() => {
    _resetRateLimitStateForTests();
    vi.restoreAllMocks();
  });

  it("uses configured bounded timeouts and circuit cooldown constants", () => {
    expect(REDIS_TIMEOUT_MS).toBe(1_000);
    expect(REDIS_CIRCUIT_COOLDOWN_MS).toBe(30_000);
  });

  it("enforces limits returned by healthy Redis pipelines", async () => {
    let counter = 0;
    const { client, multiSpy } = makeMockRedis(async () => {
      counter += 1;
      return [
        [null, counter],
        [null, 1],
      ];
    });

    const opts = { identifier: "user-1", bucket: "test", limit: 2, windowSeconds: 60 };
    const first = await rateLimitWithClient(opts, client);
    const second = await rateLimitWithClient(opts, client);
    const third = await rateLimitWithClient(opts, client);

    expect(multiSpy).toHaveBeenCalledTimes(3);
    expect(first).toMatchObject({ success: true, limit: 2, remaining: 1 });
    expect(second).toMatchObject({ success: true, limit: 2, remaining: 0 });
    expect(third).toMatchObject({ success: false, limit: 2, remaining: 0 });
  });

  it("trips circuit breaker on Redis timeout and enforces limits via memoryLimit fallback", async () => {
    const { client, multiSpy } = makeMockRedis(
      () => new Promise<never>(() => {})
    );

    const opts = { identifier: "user-timeout", bucket: "upload", limit: 2, windowSeconds: 60 };

    // First call times out quickly and consumes 1 of 2 in-memory tokens.
    const first = await rateLimitWithClient(opts, client, 25);
    expect(first).toMatchObject({ success: true, limit: 2, remaining: 1 });
    expect(multiSpy).toHaveBeenCalledTimes(1);

    // Subsequent calls during cooldown must bypass Redis completely and still enforce limit=2.
    const second = await rateLimitWithClient(opts, client, 25);
    const third = await rateLimitWithClient(opts, client, 25);
    expect(multiSpy).toHaveBeenCalledTimes(1);
    expect(second).toMatchObject({ success: true, limit: 2, remaining: 0 });
    expect(third).toMatchObject({ success: false, limit: 2, remaining: 0 });
  });

  it("trips circuit breaker on Redis pipeline errors without failing open", async () => {
    const { client, multiSpy } = makeMockRedis(async () => [
      [new Error("ECONNREFUSED"), null],
      [null, 0],
    ]);

    const opts = { identifier: "user-err", bucket: "track", limit: 1, windowSeconds: 60 };
    const first = await rateLimitWithClient(opts, client, 50);
    const second = await rateLimitWithClient(opts, client, 50);

    expect(multiSpy).toHaveBeenCalledTimes(1);
    expect(first).toMatchObject({ success: true, limit: 1, remaining: 0 });
    expect(second).toMatchObject({ success: false, limit: 1, remaining: 0 });
  });
});

describe("Task 1.5 production structural guards", () => {
  it("configures bounded ioredis timeouts and parallelizes /api/upload rateLimit checks", () => {
    const rateLimitSrc = readWorkspaceFile("lib/rate-limit.ts");
    expect(rateLimitSrc).toContain("connectTimeout: REDIS_TIMEOUT_MS");
    expect(rateLimitSrc).toContain("commandTimeout: REDIS_TIMEOUT_MS");
    expect(rateLimitSrc).toContain("retryStrategy: () => null");

    const uploadSrc = readWorkspaceFile("app/api/upload/route.ts");
    expect(uploadSrc).toContain("Promise.all([");
    expect(uploadSrc).toContain('bucket: "upload"');
    expect(uploadSrc).toContain('bucket: "upload-ip"');
  });

  it("removes CSS scroll-behavior: smooth and scopes Lenis strictly to marketing pages", () => {
    const css = readWorkspaceFile("app/globals.css");
    const cssWithoutComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(cssWithoutComments).not.toMatch(/scroll-behavior\s*:\s*smooth/i);

    const smoothScroll = readWorkspaceFile("components/providers/smooth-scroll.tsx");
    expect(smoothScroll).toContain("isMarketingPath(pathname)");
    expect(smoothScroll).toContain("isMarketingHost(window.location.hostname");
    expect(smoothScroll).toContain("prefers-reduced-motion: reduce");
    expect(smoothScroll).toContain("cancelAnimationFrame(rafId)");
    expect(smoothScroll).toContain("lenisInstance?.destroy()");
  });

  it("scopes Plus Jakarta Sans away from root layout onto display-font routes only", () => {
    const rootLayout = readWorkspaceFile("app/layout.tsx");
    expect(rootLayout).not.toContain("@fontsource/plus-jakarta-sans");
    expect(rootLayout).not.toContain("@fontsource/inter-tight");

    const displayFontRoutes = [
      "app/page.tsx",
      "app/site/[slug]/page.tsx",
      "app/site/[slug]/[pageSlug]/page.tsx",
      "app/(dashboard)/dashboard/editor/[id]/page.tsx",
    ];
    for (const file of displayFontRoutes) {
      expect(readWorkspaceFile(file)).toContain("@fontsource/plus-jakarta-sans");
    }
  });
});
