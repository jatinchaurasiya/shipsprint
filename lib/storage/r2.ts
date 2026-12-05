import "server-only";

import { S3Client, PutObjectCommand, DeleteObjectsCommand } from "@aws-sdk/client-s3";
import { randomUUID } from "node:crypto";
import { serverEnv, optionalEnv } from "@/lib/env";
import { logger } from "@/lib/logger";
import type { ValidatedSiteContent } from "@/lib/validation";

/**
 * Cloudflare R2 object storage.
 *
 * The previous implementation decided whether storage was "real" by checking
 * whether the account id or access key contained the substring "placeholder".
 * Configuration is now explicit: `serverEnv()` validates the variables and
 * throws with a message naming what is missing.
 */

let cached: S3Client | null = null;

export function getR2Client(): S3Client {
  if (cached) return cached;

  let accountId = process.env.R2_ACCOUNT_ID;
  let accessKeyId = process.env.R2_ACCESS_KEY_ID;
  let secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

  if (!accountId || !accessKeyId || !secretAccessKey) {
    const env = serverEnv();
    accountId = env.R2_ACCOUNT_ID;
    accessKeyId = env.R2_ACCESS_KEY_ID;
    secretAccessKey = env.R2_SECRET_ACCESS_KEY;
  }

  cached = new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: accessKeyId!,
      secretAccessKey: secretAccessKey!,
    },
  });

  return cached;
}

/**
 * Normalizes a tenant/user identifier for R2 object key prefixes.
 * Rejects empty identifiers or path-control characters so callers can never
 * read or write across the shared `uploads/` root.
 */
export function sanitizeTenantSegment(userId: string): string {
  const cleaned = userId.trim().replace(/[^a-zA-Z0-9_-]/g, "");
  if (!cleaned) {
    throw new Error("A valid user id is required for tenant-scoped storage.");
  }
  return cleaned;
}

function allowedAssetHosts(): Set<string> {
  const hosts = new Set<string>(["localhost", "127.0.0.1"]);

  const addHost = (raw: string | undefined) => {
    if (!raw) return;
    const trimmed = raw.trim().toLowerCase();
    if (!trimmed) return;
    try {
      const parsed = trimmed.includes("://")
        ? new URL(trimmed)
        : new URL(`https://${trimmed}`);
      if (parsed.hostname) hosts.add(parsed.hostname.toLowerCase());
    } catch {
      const clean = trimmed.replace(/^\/+|\/+$/g, "").split(":")[0];
      if (clean) hosts.add(clean);
    }
  };

  addHost(process.env.R2_PUBLIC_DOMAIN);
  addHost(process.env.NEXT_PUBLIC_APP_URL);

  for (const rootCandidate of [
    process.env.ROOT_DOMAIN,
    process.env.NEXT_PUBLIC_ROOT_DOMAIN,
  ]) {
    if (!rootCandidate) continue;
    const root = rootCandidate.trim().toLowerCase().split(":")[0];
    if (root) {
      hosts.add(root);
      hosts.add(`www.${root}`);
      hosts.add(`assets.${root}`);
    }
  }

  for (const list of [process.env.APP_HOSTS, process.env.PLATFORM_HOSTS]) {
    if (!list) continue;
    for (const item of list.split(",")) {
      addHost(item);
    }
  }

  return hosts;
}

/**
 * Extracts and validates a tenant-owned R2 key (`uploads/<ownerUserId>/<file>`)
 * from either a relative `/uploads/...` path or an allowed asset origin URL.
 *
 * Returns `null` for third-party hosts, traversal attempts, legacy unscoped
 * date paths, or URLs belonging to any other tenant.
 */
export function extractOwnedR2Key(
  rawUrl: string,
  ownerUserId: string
): string | null {
  if (typeof rawUrl !== "string" || !ownerUserId) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let safeUserId: string;
  try {
    safeUserId = sanitizeTenantSegment(ownerUserId);
  } catch {
    return null;
  }

  let parsed: URL;
  const isRelative =
    trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.startsWith("/\\");

  try {
    parsed = isRelative
      ? new URL(trimmed, "https://relative.local")
      : new URL(trimmed);
  } catch {
    return null;
  }

  if (!isRelative) {
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    if (!allowedAssetHosts().has(parsed.hostname.toLowerCase())) {
      return null;
    }
  }

  let decodedPath: string;
  try {
    decodedPath = decodeURIComponent(parsed.pathname);
  } catch {
    return null;
  }

  if (decodedPath.includes("\\")) return null;

  const key = decodedPath.replace(/^\/+/, "");
  const segments = key.split("/");
  if (segments.some((s) => s === "" || s === "." || s === "..")) {
    return null;
  }

  if (
    segments.length !== 3 ||
    segments[0] !== "uploads" ||
    segments[1] !== safeUserId
  ) {
    return null;
  }

  return key;
}

/**
 * Collects all uploaded asset URL references stored inside a site's content JSON.
 */
export function collectSiteAssetUrls(
  content: ValidatedSiteContent | null | undefined
): string[] {
  if (!content) return [];
  const urls = new Set<string>();
  const add = (value: unknown) => {
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (trimmed) urls.add(trimmed);
    }
  };

  add(content.brand?.logo_url);
  add(content.brand?.app_icon_url);
  add(content.hero?.device_screenshot_url);
  add(content.hero?.device_screenshot_url_secondary);
  add(content.release?.image_url);

  if (Array.isArray(content.screenshots)) {
    for (const s of content.screenshots) add(s);
  }
  if (Array.isArray(content.features)) {
    for (const f of content.features) add(f?.image_url);
  }
  if (Array.isArray(content.logo_wall?.logos)) {
    for (const l of content.logo_wall.logos) add(l?.image_url);
  }
  if (Array.isArray(content.showcase)) {
    for (const item of content.showcase) add(item?.image_url);
  }
  if (Array.isArray(content.testimonials)) {
    for (const t of content.testimonials) add(t?.avatar_url);
  }
  if (Array.isArray(content.pages)) {
    for (const p of content.pages) add(p?.cover_image_url);
  }

  return Array.from(urls);
}

const MIME_TO_EXTENSION: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

/**
 * Uploads a buffer under a tenant-scoped key (`uploads/<userId>/<uuid><ext>`)
 * using a canonical extension derived from verified `contentType` (never from
 * the untrusted client `fileName`) and returns its public URL.
 */
export async function uploadToR2(
  fileBuffer: Buffer,
  _fileName: string,
  contentType: string,
  userId: string
): Promise<string> {
  const safeUserId = sanitizeTenantSegment(userId);
  const normalizedMime = contentType.split(";")[0]?.trim().toLowerCase() ?? "";
  const extension = MIME_TO_EXTENSION[normalizedMime];
  if (!extension) {
    throw new Error(`Unsupported content type for upload: ${contentType}`);
  }

  const r2 = getR2Client();
  const { R2_BUCKET_NAME } = serverEnv();
  const key = `uploads/${safeUserId}/${randomUUID()}${extension}`;

  await r2.send(
    new PutObjectCommand({
      Bucket: R2_BUCKET_NAME,
      Key: key,
      Body: fileBuffer,
      ContentType: contentType,
      CacheControl: "public, max-age=31536000, immutable",
    })
  );

  const publicDomain = optionalEnv().R2_PUBLIC_DOMAIN;
  if (publicDomain && process.env.NODE_ENV === "production") {
    return `https://${publicDomain.replace(/\/$/, "")}/${key}`;
  }

  return `/${key}`;
}

/**
 * Deletes R2 objects strictly owned by `ownerUserId`.
 */
export async function deleteFromR2(
  urls: string[],
  ownerUserId: string
): Promise<number> {
  if (urls.length === 0) return 0;

  const keys = Array.from(
    new Set(
      urls
        .map((url) => extractOwnedR2Key(url, ownerUserId))
        .filter((key): key is string => Boolean(key))
    )
  );

  if (keys.length === 0) return 0;

  const { R2_BUCKET_NAME } = serverEnv();
  const r2 = getR2Client();

  let deleted = 0;
  // DeleteObjects accepts at most 1000 keys per request.
  for (let i = 0; i < keys.length; i += 1000) {
    const batch = keys.slice(i, i + 1000);
    try {
      await r2.send(
        new DeleteObjectsCommand({
          Bucket: R2_BUCKET_NAME,
          Delete: { Objects: batch.map((Key) => ({ Key })) },
        })
      );
      deleted += batch.length;
    } catch (error) {
      // Storage cleanup is best-effort: a failure here must not block the
      // database delete, or the customer can never remove a site.
      logger.exception("failed to delete R2 objects", error, {
        count: batch.length,
      });
    }
  }

  return deleted;
}
