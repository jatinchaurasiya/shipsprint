import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("server-only", () => ({}));

const { mockRateLimit } = vi.hoisted(() => ({
  mockRateLimit: vi.fn(),
}));

vi.mock("@/lib/rate-limit", () => ({
  rateLimit: mockRateLimit,
  rateLimitHeaders: vi.fn(() => ({ "X-RateLimit-Remaining": "0" })),
}));

vi.mock("@/lib/logger", () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    exception: vi.fn(),
  },
}));

import { clientKey, getClientIp } from "@/lib/request";
import { buildClientErrorPayload, reportError } from "@/lib/error-reporting";
import * as errorReportingServer from "@/lib/error-reporting-server";
import { POST } from "@/app/api/report-error/route";

describe("HIGH-5 — getClientIp anti-spoofing", () => {
  it("prefers x-real-ip over client-controlled left-most x-forwarded-for", () => {
    const req = new NextRequest("http://localhost:3000/api/track", {
      headers: {
        "x-forwarded-for": "198.51.100.99, 203.0.113.10",
        "x-real-ip": "203.0.113.10",
      },
    });
    expect(getClientIp(req)).toBe("203.0.113.10");
  });

  it("uses the right-most proxy-appended x-forwarded-for entry when x-real-ip is absent", () => {
    const req = new NextRequest("http://localhost:3000/api/track", {
      headers: {
        "x-forwarded-for": "1.2.3.4, 5.6.7.8, 203.0.113.42",
      },
    });
    expect(getClientIp(req)).toBe("203.0.113.42");
  });

  it("normalizes IPv4-mapped IPv6 addresses so clientKey cannot evade rate limits", () => {
    const v4Req = new NextRequest("http://localhost:3000/api/track", {
      headers: { "x-real-ip": "203.0.113.5", "user-agent": "TestUA" },
    });
    const mappedReq = new NextRequest("http://localhost:3000/api/track", {
      headers: { "x-real-ip": "::ffff:203.0.113.5", "user-agent": "TestUA" },
    });

    expect(getClientIp(mappedReq)).toBe("203.0.113.5");
    expect(clientKey(mappedReq)).toBe(clientKey(v4Req));
  });
});

describe("HIGH-6 — Client & Server Error Reporting", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRateLimit.mockResolvedValue({
      success: true,
      limit: 20,
      remaining: 19,
      resetAt: Date.now() + 60_000,
    });
  });

  it("removes broken @sentry/nextjs bare-specifier dynamic imports from lib/error-reporting.ts", () => {
    const src = readFileSync(resolve(process.cwd(), "lib/error-reporting.ts"), "utf8");
    expect(src).not.toContain("@sentry/nextjs");
    expect(src).not.toMatch(/\bimport\s*\(/);
    expect(src).toContain("/api/report-error");
  });

  it("builds bounded, client-safe error payloads and sends to /api/report-error in browser", () => {
    const fetchSpy = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
    vi.stubGlobal("window", { location: { pathname: "/dashboard/editor/123" } });
    vi.stubGlobal("navigator", {});
    vi.stubGlobal("fetch", fetchSpy);
    vi.spyOn(console, "error").mockImplementation(() => {});

    try {
      const payload = buildClientErrorPayload(new TypeError("Boom"), "dashboard.error-boundary", {
        digest: "DIGEST_1",
      });
      expect(payload).toMatchObject({
        where: "dashboard.error-boundary",
        name: "TypeError",
        message: "Boom",
        digest: "DIGEST_1",
        url: "/dashboard/editor/123",
      });

      const msg = reportError(new Error("Render crash"), "app.global-error-boundary", {
        digest: "DIGEST_2",
      });
      expect(msg).toBe("An unexpected error occurred. Please try again.");
      expect(fetchSpy).toHaveBeenCalledWith(
        "/api/report-error",
        expect.objectContaining({ method: "POST", keepalive: true })
      );
    } finally {
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    }
  });

  it("parses Sentry DSNs and sends authenticated Sentry envelopes server-side", async () => {
    expect(errorReportingServer.parseSentryDsn("https://pub123@o99.ingest.us.sentry.io/4567")).toEqual({
      endpointUrl: "https://o99.ingest.us.sentry.io/api/4567/envelope/",
      publicKey: "pub123",
      dsn: "https://pub123@o99.ingest.us.sentry.io/4567",
    });
    expect(errorReportingServer.parseSentryDsn("not-a-dsn")).toBeNull();

    const fetchSpy = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fetchSpy);
    process.env.SENTRY_DSN = "https://pub123@o99.ingest.us.sentry.io/4567";

    try {
      const sent = await errorReportingServer.forwardToSentryEnvelope(
        new Error("DB boom"),
        "test.route",
        { digest: "abc" }
      );
      expect(sent).toBe(true);
      expect(fetchSpy).toHaveBeenCalledWith(
        "https://o99.ingest.us.sentry.io/api/4567/envelope/",
        expect.objectContaining({
          method: "POST",
          headers: expect.objectContaining({
            "Content-Type": "application/x-sentry-envelope",
            "X-Sentry-Auth": expect.stringContaining("sentry_key=pub123"),
          }),
        })
      );
    } finally {
      delete process.env.SENTRY_DSN;
      vi.unstubAllGlobals();
    }
  });

  it("POST /api/report-error enforces rate limiting, JSON validation, and payload bounds", async () => {
    const spy = vi
      .spyOn(errorReportingServer, "reportServerError")
      .mockResolvedValue("An unexpected error occurred. Please try again.");

    mockRateLimit.mockResolvedValueOnce({
      success: false,
      limit: 20,
      remaining: 0,
      resetAt: Date.now() + 60_000,
    });
    const rateLimited = await POST(
      new NextRequest("http://localhost:3000/api/report-error", {
        method: "POST",
        body: JSON.stringify({ where: "ui", message: "fail" }),
      })
    );
    expect(rateLimited.status).toBe(429);

    const oversized = await POST(
      new NextRequest("http://localhost:3000/api/report-error", {
        method: "POST",
        body: JSON.stringify({ where: "ui", message: "x".repeat(20_000) }),
      })
    );
    expect(oversized.status).toBe(413);

    const valid = await POST(
      new NextRequest("http://localhost:3000/api/report-error", {
        method: "POST",
        headers: { "content-type": "application/json", "x-real-ip": "203.0.113.1" },
        body: JSON.stringify({
          where: "dashboard.error-boundary",
          name: "TypeError",
          message: "Cannot read properties of undefined",
          digest: "d_123",
          url: "/dashboard",
        }),
      })
    );
    expect(valid.status).toBe(200);
    expect(spy).toHaveBeenCalledWith(
      expect.any(Error),
      "client.dashboard.error-boundary",
      { digest: "d_123", path: "/dashboard" }
    );
    spy.mockRestore();
  });
});
