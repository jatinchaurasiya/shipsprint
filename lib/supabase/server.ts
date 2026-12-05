import "server-only";

import { cache } from "react";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { publicEnv } from "@/lib/env";
import { FREE_PLAN } from "@/lib/plans";
import { sessionCookieDomain } from "@/lib/redirect";
import { createTimedFetch } from "@/lib/supabase/fetch";
import type { Plan, Profile } from "@/types/database";

export type ProfileWithPlan = Profile & {
  plans?: Plan | Plan[] | null;
};

/**
 * Per-request cached Supabase server client so layouts, pages, and metadata
 * share one client instance during a single SSR render pass.
 */
export const createClient = cache(async () => {
  const cookieStore = await cookies();
  const env = publicEnv();

  return createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      global: { fetch: createTimedFetch() },
      // Scope the session cookie to the registered root domain so the owner's
      // session is also sent to customer subdomains and their own draft preview
      // works at the live URL. Host-only in local development (undefined).
      cookieOptions: { domain: sessionCookieDomain() },
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Server Components cannot write cookies. Supabase docs specify
            // swallowing this: the session refresh is performed by the edge
            // middleware, which forwards refreshed cookies via its response.
            // Never throw here or every Server Component render that happens to
            // touch an auth-scoped client would 500.
          }
        },
      },
    }
  );
});

/**
 * Per-request deduplicated authenticated user lookup.
 * Prevents DashboardLayout and child dashboard pages from issuing duplicate
 * Supabase Auth HTTP round-trips on the same render pass.
 */
export const getServerUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

/**
 * Per-request deduplicated profile + plan lookup.
 * Shared across DashboardLayout and leaf dashboard pages so `profiles` and
 * `plans` are queried at most once per request.
 */
export const getProfileWithPlan = cache(
  async (userId: string): Promise<ProfileWithPlan | null> => {
    const supabase = await createClient();
    const { data: profile } = await supabase
      .from("profiles")
      .select("*, plans(*)")
      .eq("id", userId)
      .single();

    return (profile as ProfileWithPlan | null) ?? null;
  }
);

/** Normalizes an embedded `profile.plans` relation (object or array) with FREE_PLAN fallback. */
export function extractPlan(profile: ProfileWithPlan | null | undefined): Plan {
  const embedded = profile?.plans;
  const plan = Array.isArray(embedded) ? embedded[0] : embedded;
  return plan ?? FREE_PLAN;
}
