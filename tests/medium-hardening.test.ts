import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("server-only", () => ({}));

const { mockGetUser, mockFrom, mockAdminFrom, mockR2Send } = vi.hoisted(() => ({
  mockGetUser: vi.fn(),
  mockFrom: vi.fn(),
  mockAdminFrom: vi.fn(),
  mockR2Send: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: { getUser: mockGetUser },
    from: mockFrom,
  })),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: vi.fn(() => ({ from: mockAdminFrom })),
}));

vi.mock("@/lib/rate-limit", () => ({
  rateLimit: vi.fn(async () => ({
    success: true,
    limit: 20,
    remaining: 19,
    resetAt: Date.now() + 60_000,
  })),
  rateLimitHeaders: vi.fn(() => ({})),
}));

vi.mock("@aws-sdk/client-s3", () => ({
  S3Client: class {
    send = mockR2Send;
  },
  PutObjectCommand: class {
    input: unknown;
    constructor(input: unknown) {
      this.input = input;
    }
  },
  GetObjectCommand: class {
    input: unknown;
    constructor(input: unknown) {
      this.input = input;
    }
  },
  DeleteObjectsCommand: class {
    input: unknown;
    constructor(input: unknown) {
      this.input = input;
    }
  },
}));

vi.mock("@/lib/logger", () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    exception: vi.fn(),
  },
}));

import { optionalEnv } from "@/lib/env";
import { assertCronAuthorized } from "@/lib/request";
import { sniffMime } from "@/lib/upload-mime";
import { POST as uploadPOST } from "@/app/api/upload/route";
import { GET as serveUploadGET } from "@/app/uploads/[...path]/route";
import { GET as healthGET } from "@/app/api/health/route";
import { POST as domainPOST, GET as domainGET } from "@/app/api/domains/route";

describe("Medium hardening — upload MIME sniffing, buffering, and R2 delivery CSP", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({
      data: { user: { id: "u_upload_1", email: "u@example.com" } },
    });
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "srv";
    process.env.DODO_PAYMENTS_API_KEY = "dodo";
    process.env.DODO_PAYMENTS_WEBHOOK_KEY = "dodo_wh";
    process.env.R2_ACCOUNT_ID = "acc";
    process.env.R2_ACCESS_KEY_ID = "key";
    process.env.R2_SECRET_ACCESS_KEY = "sec";
    process.env.R2_BUCKET_NAME = "shipsprint-assets";
    process.env.CRON_SECRET = "cron_secret_value";
  });

  it("sniffMime validates WEBP at bytes 8..11 and rejects generic RIFF headers (e.g. WAV)", () => {
    const wavHeader = Buffer.from("RIFF\x00\x00\x00\x00WAVEfmt ", "latin1");
    expect(sniffMime(wavHeader)).toBeNull();

    const webpHeader = Buffer.from("RIFF\x00\x00\x00\x00WEBPVP8 ", "latin1");
    expect(sniffMime(webpHeader)).toBe("image/webp");
  });

  it("rejects mismatched declared file.type vs sniffed bytes and drops attacker filename extensions", async () => {
    mockR2Send.mockResolvedValue({});

    // Fake PNG declaration carrying WebP bytes -> 415 mismatch
    const formMismatch = new FormData();
    const webpBytes = Buffer.from("RIFF\x00\x00\x00\x00WEBPVP8 ", "latin1");
    formMismatch.append(
      "file",
      new File([webpBytes], "exploit.svg", { type: "image/png" })
    );

    const mismatchRes = await uploadPOST(
      new NextRequest("http://localhost:3000/api/upload", {
        method: "POST",
        body: formMismatch,
      })
    );
    expect(mismatchRes.status).toBe(415);
    expect(mockR2Send).not.toHaveBeenCalled();

    // Valid PNG bytes with deceptive filename `.html` -> stored strictly as `.png`
    const formValid = new FormData();
    const pngBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    formValid.append(
      "file",
      new File([pngBytes], "evil.html", { type: "image/png" })
    );
    const okRes = await uploadPOST(
      new NextRequest("http://localhost:3000/api/upload", {
        method: "POST",
        body: formValid,
      })
    );
    expect(okRes.status).toBe(200);
    const okBody = await okRes.json();
    expect(okBody.url).toMatch(/^\/uploads\/u_upload_1\/[0-9a-f-]+\.png$/);
  });

  it("rejects oversized Content-Length before buffering multipart body", async () => {
    const res = await uploadPOST(
      new NextRequest("http://localhost:3000/api/upload", {
        method: "POST",
        headers: { "content-length": String(20 * 1024 * 1024) },
        body: "tiny",
      })
    );
    expect(res.status).toBe(413);
  });

  it("GET /uploads/[...path] rejects non-raster SVG objects and enforces sandbox CSP + nosniff", async () => {
    mockR2Send.mockResolvedValueOnce({
      ContentType: "image/svg+xml",
      Body: new ReadableStream({
        start(c) {
          c.enqueue(new TextEncoder().encode("<svg/>"));
          c.close();
        },
      }),
    });
    const svgRes = await serveUploadGET(
      new NextRequest("http://localhost:3000/uploads/u1/test.svg"),
      { params: Promise.resolve({ path: ["u1", "test.svg"] }) }
    );
    expect(svgRes.status).toBe(415);

    mockR2Send.mockResolvedValueOnce({
      ContentType: "image/png",
      Body: new ReadableStream({
        start(c) {
          c.enqueue(new Uint8Array([0x89, 0x50, 0x4e, 0x47]));
          c.close();
        },
      }),
    });
    const pngRes = await serveUploadGET(
      new NextRequest("http://localhost:3000/uploads/u1/test.png"),
      { params: Promise.resolve({ path: ["u1", "test.png"] }) }
    );
    expect(pngRes.status).toBe(200);
    expect(pngRes.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(pngRes.headers.get("Content-Security-Policy")).toContain("sandbox");
  });
});

describe("Medium hardening — optionalEnv without CRON_SECRET & /api/health errors", () => {
  it("optionalEnv does not throw when CRON_SECRET is unset", () => {
    const prev = process.env.CRON_SECRET;
    delete process.env.CRON_SECRET;
    try {
      expect(() => optionalEnv()).not.toThrow();
    } finally {
      if (prev !== undefined) process.env.CRON_SECRET = prev;
    }
  });

  it("assertCronAuthorized checks Bearer header via timingSafeEqual only", () => {
    process.env.CRON_SECRET = "my_secret_123";
    expect(
      assertCronAuthorized(
        new NextRequest("http://localhost:3000/api/health?token=my_secret_123")
      )
    ).toBe(false);
    expect(
      assertCronAuthorized(
        new NextRequest("http://localhost:3000/api/health", {
          headers: { authorization: "Bearer my_secret_123" },
        })
      )
    ).toBe(true);
  });

  it("GET /api/health marks failing (error) checks as 503 degraded and never exposes internals via ?token=", async () => {
    process.env.CRON_SECRET = "cron_123";
    mockAdminFrom.mockReturnValue({
      select: () => ({
        limit: async () => ({ error: null }),
      }),
    });

    // Missing NEXT_PUBLIC_SUPABASE_URL makes `missing` non-empty -> 503, and
    // ?token= in URL must NOT leak `checks` or `missing` array.
    const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    try {
      const res = await healthGET(
        new NextRequest("http://localhost:3000/api/health?token=cron_123")
      );
      const body = await res.json();
      expect(res.status).toBe(503);
      expect(body.checks).toBeUndefined();
      expect(body.missing).toBeUndefined();
    } finally {
      if (prevUrl !== undefined) process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl;
    }
  });
});

describe("Medium hardening — Domains host blocklist & DNS check throttling", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({
      data: { user: { id: "u_dom_1", email: "u@example.com" } },
    });
    process.env.ROOT_DOMAIN = "shipsprint.site";
    process.env.APP_HOSTS = "staging-edge.example.net";
    process.env.PLATFORM_HOSTS = "preview.example.net";
  });

  it("blocks APP_HOSTS and PLATFORM_HOSTS in POST /api/domains", async () => {
    mockAdminFrom.mockImplementation((table: string) => {
      if (table === "profiles") {
        return {
          select: () => ({
            eq: () => ({
              single: async () => ({
                data: { plan_id: "pro", plans: { has_custom_domain: true } },
                error: null,
              }),
            }),
          }),
        };
      }
      if (table === "sites") {
        return {
          select: () => ({
            eq: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: { id: "site_1", custom_domain: null, user_id: "u_dom_1" },
                  error: null,
                }),
              }),
            }),
          }),
        };
      }
      return {};
    });

    const req = new NextRequest("http://localhost:3000/api/domains", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        site_id: "11111111-1111-4111-8111-111111111111",
        domain: "staging-edge.example.net",
      }),
    });
    const res = await domainPOST(req);
    expect(res.status).toBe(400);
  });

  it("GET /api/domains returns cached verification when checked recently (<10s)", async () => {
    const updateSpy = vi.fn();
    mockAdminFrom.mockImplementation((table: string) => {
      if (table === "sites") {
        return {
          select: () => ({
            eq: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: {
                    id: "33333333-3333-4333-8333-333333333333",
                    custom_domain: "mybrand.com",
                    user_id: "u_dom_1",
                  },
                  error: null,
                }),
              }),
            }),
          }),
        };
      }
      if (table === "domain_verifications") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: {
                  status: "pending_validation",
                  ssl_status: "pending",
                  checked_at: new Date().toISOString(),
                },
                error: null,
              }),
            }),
          }),
          update: updateSpy,
        };
      }
      return {};
    });

    const req = new NextRequest("http://localhost:3000/api/domains?site_id=33333333-3333-4333-8333-333333333333");
    const res = await domainGET(req);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.cached).toBe(true);
    expect(updateSpy).not.toHaveBeenCalled();
  });
});

describe("Medium hardening — DB triggers for AI discovery & email capture concurrency", () => {
  it("defines guard_ai_discovery_plan trigger and locks execute in schema/production/migration", () => {
    for (const file of [
      "supabase/schema.sql",
      "production.sql",
      "supabase/migrations/022_guard_ai_discovery_and_email_cap.sql",
    ]) {
      const sql = readFileSync(resolve(process.cwd(), file), "utf8");
      expect(sql, file).toMatch(/function\s+public\.guard_ai_discovery_plan/i);
      expect(sql, file).toMatch(/create\s+trigger\s+trg_guard_ai_discovery_plan/i);
      expect(sql, file).toMatch(
        /revoke\s+execute\s+on\s+function\s+public\.guard_ai_discovery_plan\(\)\s+from\s+public,\s*anon,\s*authenticated/i
      );
      expect(sql, file).toMatch(
        /enforce_free_email_capture_cap[\s\S]{0,600}?set\s+search_path\s*=\s*public,\s*pg_temp/i
      );
      expect(sql, file).toMatch(
        /enforce_free_email_capture_cap[\s\S]{0,600}?pg_advisory_xact_lock\(hashtext\(new\.site_id::text\)\)/i
      );
    }
  });
});
