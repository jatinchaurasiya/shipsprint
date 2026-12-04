/**
 * Password-recovery link parsing.
 *
 * Supabase can deliver a recovery link in three shapes depending on the
 * project's flow type and email template:
 *
 *   1. PKCE (the app's default): `?code=...` — the browser client exchanges
 *      it automatically, and the stored verifier marks the redirect as
 *      `recovery`, so `onAuthStateChange` emits `PASSWORD_RECOVERY`.
 *   2. Legacy token_hash: `?token_hash=...&type=recovery` — must be passed to
 *      `verifyOtp({ type: "recovery" })`.
 *   3. Implicit: `#access_token=...&refresh_token=...&type=recovery` — the
 *      tokens are in the fragment and must be installed with `setSession`.
 *
 * A plain session is NOT proof that the user controls the recovery email
 * (H9). The reset page only unlocks when one of the signals above is present,
 * or when the server callback set the short-lived recovery marker cookie after
 * exchanging a recovery code.
 */

export const RECOVERY_COOKIE = "shipsprint_recovery";

export type RecoverySignal =
  | { kind: "token_hash"; tokenHash: string }
  | { kind: "implicit"; accessToken: string; refreshToken: string }
  | { kind: "pkce" }
  | { kind: "none" };

/**
 * Reads the recovery signal out of a URL's query and fragment.
 *
 * `search` is `window.location.search` (with or without the leading `?`) and
 * `hash` is `window.location.hash` (with or without the leading `#`).
 */
export function parseRecoverySignal(
  search: string,
  hash: string
): RecoverySignal {
  const query = new URLSearchParams(search.replace(/^\?/, ""));
  const fragment = new URLSearchParams(hash.replace(/^#/, ""));
  const type = query.get("type") ?? fragment.get("type");

  const tokenHash = query.get("token_hash");
  if (tokenHash && type === "recovery") {
    return { kind: "token_hash", tokenHash };
  }

  const accessToken = fragment.get("access_token");
  const refreshToken = fragment.get("refresh_token");
  if (accessToken && refreshToken && type === "recovery") {
    return { kind: "implicit", accessToken, refreshToken };
  }

  if (query.get("code")) {
    return { kind: "pkce" };
  }

  return { kind: "none" };
}

/** True when the server callback marked this browser as a recovery session. */
export function hasRecoveryMarker(cookieHeader: string): boolean {
  return cookieHeader
    .split(";")
    .some((part) => part.trim().startsWith(`${RECOVERY_COOKIE}=`));
}

/**
 * Removes the recovery marker after a successful password update.
 * Browser-only; call from an event handler or effect.
 */
export function clearRecoveryMarker(): void {
  if (typeof document === "undefined") return;
  document.cookie = `${RECOVERY_COOKIE}=; Max-Age=0; path=/; SameSite=Lax`;
}
