import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("server-only", () => ({}));

const { sendMock, s3CtorMock } = vi.hoisted(() => ({
  sendMock: vi.fn(),
  s3CtorMock: vi.fn(),
}));

vi.mock("@aws-sdk/client-s3", () => ({
  S3Client: class MockS3Client {
    constructor(config: unknown) {
      s3CtorMock(config);
    }
    send = sendMock;
  },
  PutObjectCommand: class MockPutObjectCommand {
    input: unknown;
    constructor(input: unknown) {
      this.input = input;
    }
  },
  DeleteObjectsCommand: class MockDeleteObjectsCommand {
    input: unknown;
    constructor(input: unknown) {
      this.input = input;
    }
  },
}));

const { mockGetUser, mockSupabaseFrom } = vi.hoisted(() => ({
  mockGetUser: vi.fn(),
  mockSupabaseFrom: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: { getUser: mockGetUser },
    from: mockSupabaseFrom,
  })),
}));

vi.mock("@/lib/logger", () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    exception: vi.fn(),
  },
}));

import {
  collectSiteAssetUrls,
  deleteFromR2,
  extractOwnedR2Key,
  uploadToR2,
} from "@/lib/storage/r2";
import { DELETE } from "@/app/api/sites/[id]/route";

describe("HIGH-1 — Tenant-scoped R2 object keys & IDOR protection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sendMock.mockResolvedValue({});
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service_role_test";
    process.env.DODO_PAYMENTS_API_KEY = "dodo_key_test";
    process.env.DODO_PAYMENTS_WEBHOOK_KEY = "dodo_wh_test";
    process.env.CRON_SECRET = "cron_secret_test";
    process.env.R2_ACCOUNT_ID = "acc_123";
    process.env.R2_ACCESS_KEY_ID = "key_123";
    process.env.R2_SECRET_ACCESS_KEY = "secret_123";
    process.env.R2_BUCKET_NAME = "shipsprint-assets";
    process.env.R2_PUBLIC_DOMAIN = "assets.shipsprint.site";
    process.env.ROOT_DOMAIN = "shipsprint.site";
    process.env.NEXT_PUBLIC_ROOT_DOMAIN = "shipsprint.site";
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("uploadToR2 stores objects under tenant-scoped uploads/<userId>/<uuid><ext>", async () => {
    const url = await uploadToR2(
      Buffer.from("png"),
      "app-icon.PNG",
      "image/png",
      "user_abc_123"
    );

    expect(sendMock).toHaveBeenCalledTimes(1);
    const cmd = sendMock.mock.calls[0]?.[0] as {
      input: { Key: string; Bucket: string; ContentType: string };
    };
    expect(cmd.input.Key).toMatch(/^uploads\/user_abc_123\/[0-9a-f-]+\.png$/);
    expect(url).toMatch(/^\/uploads\/user_abc_123\/[0-9a-f-]+\.png$/);
  });

  it("extractOwnedR2Key allows relative /uploads/<owner>/ and configured R2 origins only", () => {
    const owner = "user-owner-1";
    const victim = "user-victim-2";

    expect(extractOwnedR2Key(`/uploads/${owner}/shot.png?v=1`, owner)).toBe(
      `uploads/${owner}/shot.png`
    );
    expect(
      extractOwnedR2Key(`https://assets.shipsprint.site/uploads/${owner}/logo.webp`, owner)
    ).toBe(`uploads/${owner}/logo.webp`);
    expect(
      extractOwnedR2Key(`https://shipsprint.site/uploads/${owner}/hero.jpg`, owner)
    ).toBe(`uploads/${owner}/hero.jpg`);

    // Cross-tenant attempts must be rejected
    expect(
      extractOwnedR2Key(`https://assets.shipsprint.site/uploads/${victim}/secret.png`, owner)
    ).toBeNull();
    expect(extractOwnedR2Key(`/uploads/${victim}/secret.png`, owner)).toBeNull();

    // Legacy shared date prefix must not be deletable by arbitrary tenants
    expect(
      extractOwnedR2Key(`https://assets.shipsprint.site/uploads/2026-12-05/old.png`, owner)
    ).toBeNull();

    // Untrusted external hostnames and path traversal must be rejected
    expect(
      extractOwnedR2Key(`https://evil.example.com/uploads/${owner}/logo.png`, owner)
    ).toBeNull();
    expect(
      extractOwnedR2Key(`/uploads/${owner}/../${victim}/secret.png`, owner)
    ).toBeNull();
    expect(
      extractOwnedR2Key(`/uploads/${owner}/%2e%2e/${victim}/secret.png`, owner)
    ).toBeNull();
  });

  it("deleteFromR2 filters out cross-tenant and foreign-origin URLs before calling S3", async () => {
    const owner = "user-owner-1";
    const deletedCount = await deleteFromR2(
      [
        `/uploads/${owner}/owned-relative.png`,
        `https://assets.shipsprint.site/uploads/${owner}/owned-cdn.png`,
        `https://assets.shipsprint.site/uploads/${owner}/owned-cdn.png`, // duplicate
        `https://assets.shipsprint.site/uploads/victim-99/stolen.png`,
        `https://attacker.com/uploads/${owner}/fake.png`,
        `https://assets.shipsprint.site/uploads/2026-10-01/legacy.png`,
      ],
      owner
    );

    expect(deletedCount).toBe(2);
    expect(sendMock).toHaveBeenCalledTimes(1);
    const cmd = sendMock.mock.calls[0]?.[0] as {
      input: { Delete: { Objects: { Key: string }[] } };
    };
    expect(cmd.input.Delete.Objects).toEqual([
      { Key: `uploads/${owner}/owned-relative.png` },
      { Key: `uploads/${owner}/owned-cdn.png` },
    ]);
  });

  it("collectSiteAssetUrls captures all nested asset fields across site content", () => {
    const urls = collectSiteAssetUrls({
      brand: {
        name: "MyApp",
        logo_url: "/uploads/u1/logo.png",
        app_icon_url: "/uploads/u1/icon.png",
      },
      hero: {
        app_name: "MyApp",
        badge_text: "New",
        header: "Launch faster",
        short_description: "Desc",
        device_screenshot_url: "/uploads/u1/hero-1.png",
        device_screenshot_url_secondary: "/uploads/u1/hero-2.png",
      },
      features: [
        {
          id: "f1",
          icon: "sparkles",
          title: "Fast",
          description: "Fast",
          image_url: "/uploads/u1/feature-1.png",
        },
      ],
      logo_wall: {
        eyebrow: "Trusted",
        logos: [{ id: "l1", name: "Acme", image_url: "https://assets.shipsprint.site/uploads/u1/wall.png" }],
      },
      release: {
        eyebrow: "Release",
        title: "v2",
        description: "Notes",
        version: "2.0",
        rating: "4.9",
        rating_count: "100",
        age_rating: "4+",
        chart_rank: "#1",
        release_notes: ["New"],
        image_url: "/uploads/u1/release.png",
      },
      showcase: [
        {
          id: "s1",
          title: "Showcase",
          description: "Desc",
          align: "left",
          image_url: "https://assets.shipsprint.site/uploads/u1/showcase.png",
        },
      ],
      testimonials: [
        {
          id: "t1",
          name: "Jane",
          role: "CEO",
          quote: "Great",
          avatar_url: "https://assets.shipsprint.site/uploads/u1/avatar.png",
        },
      ],
      pages: [
        {
          id: "p1",
          slug: "launch-post",
          title: "Launch",
          page_type: "blog",
          content_markdown: "Hello",
          cover_image_url: "https://assets.shipsprint.site/uploads/u1/blog-cover.png",
        },
      ],
      store_links: {},
      screenshots: ["https://assets.shipsprint.site/uploads/u1/screen-1.png"],
      footer: {
        brand_name: "MyApp",
        legal_links: [],
        contact_email: "",
      },
    });

    expect(urls).toHaveLength(11);
    expect(urls).toContain("/uploads/u1/hero-1.png");
    expect(urls).toContain("/uploads/u1/feature-1.png");
    expect(urls).toContain("https://assets.shipsprint.site/uploads/u1/blog-cover.png");
  });

  it("DELETE /api/sites/[id] purges only unreferenced tenant-owned assets and blocks cross-tenant IDOR", async () => {
    const ownerId = "attacker_user";
    const victimId = "victim_user";

    mockGetUser.mockResolvedValue({ data: { user: { id: ownerId } } });

    let selectCount = 0;
    mockSupabaseFrom.mockImplementation((table: string) => {
      if (table !== "sites") throw new Error(`Unexpected table ${table}`);
      return {
        select: () => ({
          eq: () => {
            selectCount += 1;
            if (selectCount === 1) {
              // Initial site ownership + content load
              return {
                eq: () => ({
                  single: async () => ({
                    data: {
                      id: "11111111-1111-4111-8111-111111111111",
                      user_id: ownerId,
                      content: {
                        brand: {
                          name: "Attacker",
                          logo_url: `/uploads/${ownerId}/shared-logo.png`,
                        },
                        hero: {
                          app_name: "Attacker",
                          badge_text: "",
                          header: "Hi",
                          short_description: "",
                          device_screenshot_url: `/uploads/${ownerId}/orphan-hero.png`,
                        },
                        screenshots: [
                          `https://assets.shipsprint.site/uploads/${victimId}/victim-screenshot.png`,
                        ],
                        pages: [
                          {
                            id: "p1",
                            slug: "post",
                            title: "Post",
                            page_type: "blog",
                            content_markdown: "Hi",
                            cover_image_url: `https://assets.shipsprint.site/uploads/${ownerId}/orphan-blog.png`,
                          },
                        ],
                      },
                    },
                    error: null,
                  }),
                }),
              };
            }
            // Remaining sites owned by the same user still use shared-logo.png
            return Promise.resolve({
              data: [
                {
                  content: {
                    brand: {
                      name: "Other Site",
                      logo_url: `/uploads/${ownerId}/shared-logo.png`,
                    },
                  },
                },
              ],
              error: null,
            });
          },
        }),
        delete: () => ({
          eq: () => ({
            eq: async () => ({ error: null }),
          }),
        }),
      };
    });

    const req = new NextRequest("http://localhost:3000/api/sites/11111111-1111-4111-8111-111111111111", {
      method: "DELETE",
    });
    const res = await DELETE(req, {
      params: Promise.resolve({ id: "11111111-1111-4111-8111-111111111111" }),
    });

    // Give the async best-effort cleanup microtask a turn to settle.
    await new Promise((r) => setTimeout(r, 10));

    expect(res.status).toBe(200);
    expect(sendMock).toHaveBeenCalledTimes(1);
    const cmd = sendMock.mock.calls[0]?.[0] as {
      input: { Delete: { Objects: { Key: string }[] } };
    };
    // Only the user's two genuinely orphaned objects should be deleted:
    // - shared-logo.png preserved (still referenced by another site of ownerId)
    // - victim-screenshot.png blocked (belongs to victimId)
    expect(cmd.input.Delete.Objects).toEqual([
      { Key: `uploads/${ownerId}/orphan-hero.png` },
      { Key: `uploads/${ownerId}/orphan-blog.png` },
    ]);
  });
});
