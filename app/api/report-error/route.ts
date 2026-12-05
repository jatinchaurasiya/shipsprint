import { NextResponse, type NextRequest } from "next/server";
import { reportServerError } from "@/lib/error-reporting-server";
import { rateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { clientKey } from "@/lib/request";
import { clientErrorReportSchema, firstIssue } from "@/lib/validation";

/**
 * First-party client error ingestion endpoint (HIGH-6).
 *
 * Client error boundaries POST sanitized error metadata here instead of
 * trying to import server-only secrets (`SENTRY_DSN`) or `@sentry/nextjs`
 * in the browser bundle. Rate-limited per client key and size-capped.
 */

export const runtime = "nodejs";

const MAX_REPORT_BYTES = 16 * 1024;

export async function POST(request: NextRequest) {
  const limit = await rateLimit({
    identifier: clientKey(request),
    bucket: "client-error-report",
    limit: 20,
    windowSeconds: 60,
  });

  if (!limit.success) {
    return NextResponse.json(
      { error: "Too many error reports." },
      { status: 429, headers: rateLimitHeaders(limit) }
    );
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (Buffer.byteLength(rawBody, "utf8") > MAX_REPORT_BYTES) {
    return NextResponse.json({ error: "Payload too large." }, { status: 413 });
  }

  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Expected JSON body." }, { status: 400 });
  }

  const parsed = clientErrorReportSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: firstIssue(parsed.error) }, { status: 400 });
  }

  const { where, name, message, digest, stack, url } = parsed.data;
  const reconstructed = new Error(message);
  reconstructed.name = name || "ClientError";
  if (stack) {
    reconstructed.stack = stack;
  }

  await reportServerError(reconstructed, `client.${where}`, {
    ...(digest ? { digest } : {}),
    ...(url ? { path: url } : {}),
  });

  return NextResponse.json({ received: true });
}
