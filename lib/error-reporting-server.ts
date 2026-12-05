import "server-only";
import { randomUUID } from "node:crypto";
import { logger } from "@/lib/logger";

export interface ParsedSentryDsn {
  endpointUrl: string;
  publicKey: string;
  dsn: string;
}

/**
 * Parses a standard Sentry DSN (`https://<key>@<host>/<projectId>`) into the
 * HTTPS envelope ingest endpoint and auth key without requiring `@sentry/nextjs`.
 */
export function parseSentryDsn(rawDsn: string | undefined): ParsedSentryDsn | null {
  const trimmed = rawDsn?.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (
      (parsed.protocol !== "https:" && parsed.protocol !== "http:") ||
      !parsed.username ||
      !parsed.host
    ) {
      return null;
    }

    const segments = parsed.pathname.split("/").filter(Boolean);
    const projectId = segments.pop();
    if (!projectId) return null;

    const prefix = segments.length > 0 ? `/${segments.join("/")}` : "";
    const endpointUrl = `${parsed.protocol}//${parsed.host}${prefix}/api/${projectId}/envelope/`;

    return {
      endpointUrl,
      publicKey: parsed.username,
      dsn: trimmed,
    };
  } catch {
    return null;
  }
}

/**
 * Forwards an error event directly to Sentry's Envelope API over HTTPS using a
 * bounded 3s timeout. Never throws into caller control flow.
 */
export async function forwardToSentryEnvelope(
  error: unknown,
  where: string,
  context?: Record<string, unknown>
): Promise<boolean> {
  const parsed = parseSentryDsn(process.env.SENTRY_DSN);
  if (!parsed) return false;

  const errObj = error instanceof Error ? error : null;
  const errName = (errObj?.name || "Error").slice(0, 120);
  const errMessage = (errObj?.message || String(error ?? "Unknown error")).slice(
    0,
    1000
  );
  const eventId = randomUUID().replace(/-/g, "");
  const nowIso = new Date().toISOString();

  const envelopeHeader = JSON.stringify({
    event_id: eventId,
    sent_at: nowIso,
    dsn: parsed.dsn,
  });
  const itemHeader = JSON.stringify({ type: "event" });
  const eventPayload = JSON.stringify({
    event_id: eventId,
    timestamp: Math.floor(Date.now() / 1000),
    platform: "javascript",
    level: "error",
    message: errMessage,
    tags: { where },
    extra: context ?? {},
    exception: {
      values: [
        {
          type: errName,
          value: errMessage,
        },
      ],
    },
  });

  try {
    const res = await fetch(parsed.endpointUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-sentry-envelope",
        "X-Sentry-Auth": `Sentry sentry_version=7, sentry_client=shipsprint/1.0, sentry_key=${parsed.publicKey}`,
      },
      body: `${envelopeHeader}\n${itemHeader}\n${eventPayload}`,
      signal: AbortSignal.timeout(3_000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Server-side error reporting.
 *
 * Logs through the structured JSON logger at error level (firing log-based
 * alerts) and forwards to Sentry's ingest API when `SENTRY_DSN` is configured.
 */
export async function reportServerError(
  error: unknown,
  where: string,
  context?: Record<string, unknown>
): Promise<string> {
  logger.exception(where, error, context);
  await forwardToSentryEnvelope(error, where, context);
  return "An unexpected error occurred. Please try again.";
}
