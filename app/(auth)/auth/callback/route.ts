import { createClient } from "@/lib/supabase/server";
import { canonicalOrigin, safeRedirectPath } from "@/lib/redirect";
import { RECOVERY_COOKIE } from "@/lib/recovery";
import { NextResponse, type NextRequest } from "next/server";

/**
 * How long the recovery marker stays valid. A reset link is single-use and the
 * user should complete the form promptly; ten minutes is enough without
 * leaving a long-lived marker on the browser.
 */
const RECOVERY_MARKER_TTL_SECONDS = 10 * 60;

function redirectWithRecoveryMarker(
  next: string,
  origin: string,
  isRecovery: boolean
): NextResponse {
  const response = NextResponse.redirect(new URL(next, origin));

  if (isRecovery) {
    response.cookies.set(RECOVERY_COOKIE, "1", {
      // Readable by the reset page (it is a UI signal, not a credential).
      httpOnly: false,
      sameSite: "lax",
      secure: origin.startsWith("https://"),
      maxAge: RECOVERY_MARKER_TTL_SECONDS,
      path: "/",
    });
  }

  return response;
}

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const tokenHash = requestUrl.searchParams.get("token_hash");
  const type = requestUrl.searchParams.get("type");
  const flowId = requestUrl.searchParams.get("flow_id") ?? undefined;
  const next = safeRedirectPath(requestUrl.searchParams.get("next"));

  // `requestUrl.origin` is the container's own address in the production
  // deployment, not the public origin the user arrived on, so redirects built
  // from it send the browser to 0.0.0.0:3000. See canonicalOrigin.
  const origin = canonicalOrigin(requestUrl.origin);

  // PKCE flow. `exchangeCodeForSession` reports the redirect type recorded in
  // the PKCE verifier; a password-recovery code yields "recovery". The public
  // type does not include it, but it is present at runtime.
  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(
      code,
      flowId ? { flowId } : undefined
    );
    if (!error) {
      const redirectType = (
        data as { redirectType?: string | null } | null
      )?.redirectType;
      const isRecovery =
        redirectType === "recovery" ||
        (next === "/reset-password" && type === "recovery");

      return redirectWithRecoveryMarker(next, origin, isRecovery);
    }
  }

  // Legacy token_hash email template: verify the one-time token server-side
  // instead of leaving a valid recovery link stuck on "Reset Link Expired".
  if (tokenHash && type === "recovery") {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: "recovery",
    });
    if (!error) {
      return redirectWithRecoveryMarker(next, origin, true);
    }
  }

  const errorParam =
    requestUrl.searchParams.get("error_description") ||
    requestUrl.searchParams.get("error") ||
    "auth_callback_failed";

  return NextResponse.redirect(
    new URL(`/login?error=${encodeURIComponent(errorParam)}`, origin)
  );
}
