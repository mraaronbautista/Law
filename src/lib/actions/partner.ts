"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ActionResult } from "@/lib/actions/auth";

export async function linkPartner(formData: FormData): Promise<ActionResult> {
  const partnerEmail = String(formData.get("partnerEmail") ?? "")
    .trim()
    .toLowerCase();
  if (!partnerEmail) return { error: "Enter your partner's email." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  if (partnerEmail === user.email?.toLowerCase()) {
    return { error: "That's your own email." };
  }

  // Cross-account writes require the service role: each account's update
  // policy only allows editing its own row, but linking has to update both.
  const admin = createAdminClient();

  const { data: partnerProfile, error: lookupError } = await admin
    .from("profiles")
    .select("id")
    .eq("email", partnerEmail)
    .maybeSingle();

  if (lookupError) return { error: lookupError.message };
  if (!partnerProfile) {
    return { error: "No account found with that email yet — have them sign up first." };
  }

  const [{ error: selfError }, { error: partnerError }] = await Promise.all([
    admin.from("profiles").update({ partner_id: partnerProfile.id }).eq("id", user.id),
    admin.from("profiles").update({ partner_id: user.id }).eq("id", partnerProfile.id),
  ]);

  if (selfError) return { error: selfError.message };
  if (partnerError) return { error: partnerError.message };

  revalidatePath("/account");
  revalidatePath("/dashboard");
  return { error: null };
}

export async function unlinkPartner(): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("partner_id")
    .eq("id", user.id)
    .maybeSingle();

  const updates = [admin.from("profiles").update({ partner_id: null }).eq("id", user.id)];
  if (profile?.partner_id) {
    updates.push(admin.from("profiles").update({ partner_id: null }).eq("id", profile.partner_id));
  }
  await Promise.all(updates);

  revalidatePath("/account");
  revalidatePath("/dashboard");
  return { error: null };
}
