/**
 * Bounded fetch wrapper for Supabase clients.
 *
 * Without an explicit timeout, a stalled TCP socket or hung Supabase GoTrue
 * SMTP/auth call keeps `auth.signUp()`, `auth.signInWithPassword()`, or SSR
 * `auth.getUser()` hanging until the browser or reverse proxy drops the
 * connection.
 */
export const SUPABASE_FETCH_TIMEOUT_MS = 15_000;

export function createTimedFetch(
  timeoutMs: number = SUPABASE_FETCH_TIMEOUT_MS,
  baseFetch: typeof fetch = fetch
): typeof fetch {
  return (input, init) => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      controller.abort(
        new DOMException(
          `Supabase request timed out after ${timeoutMs}ms`,
          "TimeoutError"
        )
      );
    }, timeoutMs);

    const externalSignal = init?.signal;
    const onExternalAbort = () => controller.abort(externalSignal?.reason);

    if (externalSignal) {
      if (externalSignal.aborted) {
        clearTimeout(timer);
        controller.abort(externalSignal.reason);
      } else {
        externalSignal.addEventListener("abort", onExternalAbort, {
          once: true,
        });
      }
    }

    return baseFetch(input, { ...init, signal: controller.signal }).finally(
      () => {
        clearTimeout(timer);
        externalSignal?.removeEventListener("abort", onExternalAbort);
      }
    );
  };
}
