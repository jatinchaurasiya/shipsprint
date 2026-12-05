/**
 * Client-safe error reporting.
 *
 * Forwards caught client errors from React error boundaries (`app/global-error.tsx`,
 * `app/(dashboard)/error.tsx`) to our first-party rate-limited server endpoint
 * (`POST /api/report-error`), which records them through the structured JSON
 * logger and forwards to Sentry (`SENTRY_DSN`) when configured.
 *
 * Keeping reporting server-mediated avoids:
 *   - leaking/requiring `SENTRY_DSN` in client bundles
 *   - shipping unresolvable `webpackIgnore` bare specifiers to browsers
 */

export interface ClientErrorPayload {
  where: string;
  name: string;
  message: string;
  digest?: string;
  stack?: string;
  url?: string;
}

export function buildClientErrorPayload(
  error: unknown,
  where: string,
  context?: Record<string, unknown>
): ClientErrorPayload {
  const errObj = error instanceof Error ? error : null;
  const rawMessage = errObj?.message ?? String(error ?? "Unknown client error");
  const rawName = errObj?.name ?? "Error";
  const digest =
    typeof context?.digest === "string"
      ? context.digest.slice(0, 120)
      : undefined;

  return {
    where: where.slice(0, 120),
    name: rawName.slice(0, 120),
    message: rawMessage.slice(0, 1000),
    ...(digest ? { digest } : {}),
    ...(errObj?.stack ? { stack: errObj.stack.slice(0, 4000) } : {}),
    ...(typeof window !== "undefined" && window.location?.pathname
      ? { url: window.location.pathname.slice(0, 512) }
      : {}),
  };
}

/**
 * Reports a caught error from a client error boundary. Logs to the browser
 * console and delivers a sanitized payload to `POST /api/report-error`.
 * Returns a client-safe user message.
 */
export function reportError(
  error: unknown,
  where: string,
  context?: Record<string, unknown>
): string {
  console.error(`[${where}]`, error);

  if (typeof window !== "undefined") {
    try {
      const body = JSON.stringify(
        buildClientErrorPayload(error, where, context)
      );

      if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
        const queued = navigator.sendBeacon(
          "/api/report-error",
          new Blob([body], { type: "application/json" })
        );
        if (queued) {
          return "An unexpected error occurred. Please try again.";
        }
      }

      if (typeof fetch === "function") {
        void fetch("/api/report-error", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body,
          keepalive: true,
        }).catch(() => {});
      }
    } catch {
      // Reporting must never throw into React's error boundary render path.
    }
  }

  return "An unexpected error occurred. Please try again.";
}

/**
 * True when upstream Sentry error forwarding is configured on the server
 * (used by `/api/health`).
 */
export function isErrorReportingConfigured(): boolean {
  return Boolean(process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN);
}
