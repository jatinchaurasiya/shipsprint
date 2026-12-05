/**
 * Login error message handling.
 *
 * `useSearchParams().get("error")` already percent-decodes once. Decoding it a
 * second time throws `URIError: URI malformed` for inputs like `?error=%`,
 * which crashed the login page during render (H11).
 *
 * This helper never decodes again. It also strips control characters and caps
 * the reflected value so a crafted query cannot bloat or distort the page.
 */

const MAX_ERROR_LENGTH = 200;

const AUTH_CALLBACK_FAILED =
  "Authentication callback failed. Please try again.";

export function loginErrorMessage(raw: string | null | undefined): string | null {
  if (!raw) return null;

  if (raw === "auth_callback_failed") {
    return AUTH_CALLBACK_FAILED;
  }

  // Already decoded by URLSearchParams: use as-is. Remove control characters
  // (including newlines) and cap the length of the reflected text.
  const cleaned = raw
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim()
    .slice(0, MAX_ERROR_LENGTH);

  return cleaned.length > 0 ? cleaned : null;
}

const TIMEOUT_ERROR_MESSAGE =
  "The authentication service took too long to respond. Please check your connection and try again.";
const NETWORK_ERROR_MESSAGE =
  "Could not reach the authentication service. Please check your connection and try again.";

/**
 * Formats runtime/network/timeout errors from Supabase browser auth calls into
 * readable, actionable messages instead of raw `AbortError` or `TimeoutError`
 * DOMExceptions.
 */
export function formatAuthRequestError(
  err: unknown,
  fallback: string = "An unexpected error occurred. Please try again."
): string {
  if (typeof err === "string") {
    const trimmed = err.trim();
    if (!trimmed) return fallback;
    if (/timed out|timeout|aborted|abort/i.test(trimmed)) {
      return TIMEOUT_ERROR_MESSAGE;
    }
    if (/failed to fetch|networkerror|fetch failed/i.test(trimmed)) {
      return NETWORK_ERROR_MESSAGE;
    }
    return trimmed;
  }

  if (err && typeof err === "object") {
    const name = "name" in err && typeof err.name === "string" ? err.name : "";
    const message =
      "message" in err && typeof err.message === "string"
        ? err.message.trim()
        : "";

    if (
      name === "TimeoutError" ||
      name === "AbortError" ||
      /timed out|timeout|aborted|abort/i.test(message)
    ) {
      return TIMEOUT_ERROR_MESSAGE;
    }
    if (/failed to fetch|networkerror|fetch failed/i.test(message)) {
      return NETWORK_ERROR_MESSAGE;
    }
    if (message) return message;
  }

  return fallback;
}
