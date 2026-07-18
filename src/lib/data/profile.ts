import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

export interface CurrentUserContext {
  userId: string;
  profile: Profile;
  partnerProfile: Profile | null;
}

/** Loads the signed-in user's profile and, if linked, their partner's profile. Assumes proxy has already gated the route. */
export async function getCurrentUserContext(): Promise<CurrentUserContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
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
}
