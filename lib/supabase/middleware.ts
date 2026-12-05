import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { publicEnv, isProduction } from "@/lib/env";
import { sessionCookieDomain } from "@/lib/redirect";
import { createTimedFetch } from "@/lib/supabase/fetch";

/**
 * Refreshes the Supabase session and returns the current user.
 *
 * `extraRequestHeaders` (such as `x-nonce` and `Content-Security-Policy`) are
 * forwarded on the underlying `NextResponse.next({ request: { headers } })` so
 * Server Components can read them via `headers()` even when Supabase refreshes
 * auth cookies mid-request.
 */
export async function updateSession(
  request: NextRequest,
  extraRequestHeaders?: Headers
) {
  const buildNextResponse = () => {
    if (!extraRequestHeaders) {
      return NextResponse.next({ request });
    }
    const headers = new Headers(extraRequestHeaders);
    const cookieHeader = request.cookies.toString();
    if (cookieHeader) {
      headers.set("cookie", cookieHeader);
    }
    return NextResponse.next({
      request: { headers },
    });
  };

  let supabaseResponse = buildNextResponse();

  let url: string;
  let anonKey: string;
  try {
    ({ NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_ANON_KEY: anonKey } =
      publicEnv());
  } catch (error) {
    if (isProduction()) throw error;
    return { supabaseResponse, user: null };
  }

  const supabase = createServerClient(url, anonKey, {
    global: { fetch: createTimedFetch() },
    // Scope the session cookie to the registered root domain so the owner's
    // session is also sent to customer subdomains (draft previews at the live
    // URL). Host-only in local development (undefined).
    cookieOptions: { domain: sessionCookieDomain() },
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = buildNextResponse();
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  return { supabaseResponse, user };
}
