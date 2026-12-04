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
