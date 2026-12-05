import "server-only";
import { logger } from "@/lib/logger";
import { forwardToSentry } from "@/lib/error-reporting";

/**
 * Server-side error reporting.
 *
 * M6a: logs through the structured JSON logger at error level (so log-based
 * alerting fires) and forwards to Sentry when configured. Use this from route
 * handlers and server components; client boundaries use `reportError` from
 * `lib/error-reporting` instead.
 */
export async function reportServerError(
  error: unknown,
  where: string,
  context?: Record<string, unknown>
): Promise<string> {
  logger.exception(where, error, context);
  await forwardToSentry(error, where, context);
  return "An unexpected error occurred. Please try again.";
}