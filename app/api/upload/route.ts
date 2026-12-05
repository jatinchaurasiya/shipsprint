import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { uploadToR2 } from "@/lib/storage/r2";
import { isDevelopment } from "@/lib/env";
import { logger } from "@/lib/logger";
import { rateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { clientKey } from "@/lib/request";
import {
  ALLOWED_UPLOAD_MIME_TYPES,
  normalizeDeclaredMime,
  sniffMime,
} from "@/lib/upload-mime";

/**
 * Image upload for logos and screenshots.
 *
 * Three defects in the previous version:
 *   1. `image/svg+xml` was allow-listed. SVG is an active document format that
 *      can carry <script> and event handlers; the R2 bucket is public and the
 *      URL is shown in the editor, so opening it directly executes the script.
 *   2. When R2 was unconfigured it returned a base64 data URL. That value was
 *      then persisted into `sites.content` jsonb on the next save, putting
 *      multi-megabyte strings in the database and in the RSC payload.
 *   3. There was no rate limit, so a single account could claim unbounded
 *      storage.
 */

const MAX_BYTES = 8 * 1024 * 1024;
const MAX_MULTIPART_BYTES = MAX_BYTES + 64 * 1024;
const ALLOWED_MIME_TYPES = ALLOWED_UPLOAD_MIME_TYPES;

async function parseBoundedFormData(
  request: NextRequest,
  maxBytes: number
): Promise<FormData | "too_large" | "invalid"> {
  const rawLength = request.headers.get("content-length");
  if (rawLength !== null) {
    const contentLength = Number(rawLength);
    if (Number.isFinite(contentLength) && contentLength > maxBytes) {
      return "too_large";
    }
  }

  if (!request.body) {
    try {
      return await request.formData();
    } catch {
      return "invalid";
    }
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => {});
      return "too_large";
    }
    chunks.push(value);
  }

  const combined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    const headers = new Headers(request.headers);
    headers.delete("content-length");
    return await new Response(combined, { headers }).formData();
  } catch {
    return "invalid";
  }
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [limit, secondary] = await Promise.all([
    rateLimit({
      identifier: user.id,
      bucket: "upload",
      limit: 20,
      windowSeconds: 3600,
    }),
    // Secondary guard keyed on the caller, so a shared NAT cannot be used to
    // exhaust the account.
    rateLimit({
      identifier: clientKey(request),
      bucket: "upload-ip",
      limit: 60,
      windowSeconds: 3600,
    }),
  ]);

  if (!limit.success) {
    return NextResponse.json(
      { error: "Upload limit reached. Try again later." },
      { status: 429, headers: rateLimitHeaders(limit) }
    );
  }

  if (!secondary.success) {
    return NextResponse.json(
      { error: "Too many uploads from this network. Try again later." },
      { status: 429, headers: rateLimitHeaders(secondary) }
    );
  }

  const formResult = await parseBoundedFormData(request, MAX_MULTIPART_BYTES);
  if (formResult === "too_large") {
    return NextResponse.json(
      { error: "File exceeds the 8MB limit." },
      { status: 413 }
    );
  }
  if (formResult === "invalid") {
    return NextResponse.json(
      { error: "Expected multipart/form-data." },
      { status: 400 }
    );
  }
  const formData = formResult;

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided." }, { status: 400 });
  }

  if (file.size === 0) {
    return NextResponse.json({ error: "File is empty." }, { status: 400 });
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "File exceeds the 8MB limit." },
      { status: 413 }
    );
  }

  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return NextResponse.json(
      {
        error: `Unsupported file type. Allowed: PNG, JPEG, WebP, GIF. SVG is not accepted for security reasons.`,
      },
      { status: 415 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  // Verify the bytes actually match the declared type. `File.type` is
  // client-supplied and trivially spoofed.
  const sniffed = sniffMime(buffer);
  if (!sniffed) {
    return NextResponse.json(
      { error: "File content is not a recognised image." },
      { status: 415 }
    );
  }

  if (normalizeDeclaredMime(file.type) !== sniffed) {
    return NextResponse.json(
      { error: "File content does not match its declared image type." },
      { status: 415 }
    );
  }

  try {
    const url = await uploadToR2(buffer, file.name, sniffed, user.id);
    return NextResponse.json({ url });
  } catch (error) {
    // The previous version silently substituted a base64 data URL here, which
    // ended up persisted inside sites.content. A failed upload is an error.
    logger.exception("upload failed", error, { user_id: user.id });

    if (isDevelopment()) {
      return NextResponse.json(
        {
          error:
            "Object storage is not configured. Set the R2_* variables in .env.local.",
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { error: "Upload failed. Please try again." },
      { status: 503 }
    );
  }
}
