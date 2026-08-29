import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

export interface CurrentUserContext {
  userId: string;
  profile: Profile;
  partnerProfile: Profile | null;
}

/**
 * Loads the signed-in user's profile and, if linked, their partner's profile.
 *
 * Uses getSession() (reads the local cookie) rather than getUser() (a network
 * round-trip to Supabase to re-verify the JWT) — safe here specifically
 * because proxy.ts already ran the authoritative getUser() check on this same
 * request and redirects unauthenticated requests away before this ever runs.
 * Calling getUser() again here would just double that round-trip on every
 * authenticated page load for no added security.
 *
 * Wrapped in React's cache() so the layout and a page can both call this in
 * the same request without redoing the Supabase queries — the second call
 * reuses the first's result instead of re-fetching.
 */
export const getCurrentUserContext = cache(async (): Promise<CurrentUserContext | null> => {
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user;
  if (!user) return null;

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (!profile) return null;

  let partnerProfile: Profile | null = null;
  if (profile.partner_id) {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", profile.partner_id)
      .single();
    partnerProfile = data ?? null;
  }

  return { userId: user.id, profile, partnerProfile };
});
