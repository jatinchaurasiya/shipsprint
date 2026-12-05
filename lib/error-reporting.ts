/**
 * Client-safe error reporting.
 *
 * M6a: `SENTRY_DSN` existed in the env schema but nothing consumed it, so
 * segment errors were invisible to operators. This module is safe to import
 * from client error boundaries: it never imports `server-only`.
 *
 *   - Always logs to the browser console.
 *   - When SENTRY_DSN is configured AND the optional `@sentry/nextjs` package
 *     is installed, forwards the error to Sentry (loaded lazily, typed
 *     loosely so the app builds without the package).
 *
 * Server code should use `reportServerError` from `lib/error-reporting-server`
 * so the structured JSON logger is used.
 */

/** Minimal shape of the Sentry SDK surface this module uses. */
export interface SentryLike {
  captureException: (
    error: Error,
    context?: { tags?: Record<string, string>; extra?: Record<string, unknown> }
  ) => unknown;
}

let sentryPromise: Promise<SentryLike | null> | null = null;

export async function loadSentry(): Promise<SentryLike | null> {
  if (!process.env.SENTRY_DSN) return null;
  if (!sentryPromise) {
    // The package is optional; a variable specifier keeps TypeScript from
    // resolving it at build time, so the app builds without it.
    const specifier = "@sentry/nextjs";
    sentryPromise = import(/* webpackIgnore: true */ specifier)
      .then((mod) => mod as unknown as SentryLike)
      .catch(() => null);
  }
  return sentryPromise;
}

export async function forwardToSentry(
  error: unknown,
  where: string,
  context?: Record<string, unknown>
): Promise<void> {
  const sentry = await loadSentry();
  if (!sentry) return;
  try {
    sentry.captureException(
      error instanceof Error ? error : new Error(String(error)),
      { tags: { where }, extra: context }
    );
  } catch {
    // Reporting must never throw into the render path.
  }
}

/**
 * Reports a caught error from a client error boundary. Logs to the console
 * and forwards to Sentry when configured. Returns a client-safe message.
 */
export function reportError(
  error: unknown,
  where: string,
  context?: Record<string, unknown>
): string {
  console.error(`[${where}]`, error);
  void forwardToSentry(error, where, context);
  return "An unexpected error occurred. Please try again.";
}

/** True when a Sentry DSN is configured (used by the health endpoint). */
export function isErrorReportingConfigured(): boolean {
  return Boolean(process.env.SENTRY_DSN);
}