"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { reviewDigest } from "@/lib/claude";
import type { ActionResult } from "@/lib/actions/auth";

export async function saveDigest(formData: FormData): Promise<ActionResult> {
  const readingAssignmentId = String(formData.get("readingAssignmentId") ?? "");
  const content = String(formData.get("content") ?? "").trim();
  if (!readingAssignmentId) return { error: "Missing reading." };
  if (!content) return { error: "Write something first." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  const { data: existing } = await supabase
    .from("digests")
    .select("id")
    .eq("user_id", user.id)
    .eq("reading_assignment_id", readingAssignmentId)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("digests")
      .update({ content, updated_at: new Date().toISOString(), ai_feedback: null })
      .eq("id", existing.id);
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase
      .from("digests")
      .insert({ user_id: user.id, reading_assignment_id: readingAssignmentId, content });
    if (error) return { error: error.message };
  }

  revalidatePath(`/readings/${readingAssignmentId}/digest`);
  revalidatePath("/digests");
  redirect(`/readings/${readingAssignmentId}/digest`);
}

export async function requestDigestFeedback(formData: FormData): Promise<ActionResult> {
  const digestId = String(formData.get("digestId") ?? "");
  if (!digestId) return { error: "Missing digest." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  const { data: digest } = await supabase
    .from("digests")
    .select("id, content, reading_assignment_id, reading_assignments(title, resolved_text)")
    .eq("id", digestId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!digest) return { error: "Digest not found." };

  const reading = digest.reading_assignments as unknown as {
    title: string;
    resolved_text: string | null;
  } | null;

  if (!reading?.resolved_text) {
    return { error: "We don't have the case text yet — open the reading page first so we can look it up." };
  }

  const feedback = await reviewDigest(reading.resolved_text, digest.content);

  const { error } = await supabase.from("digests").update({ ai_feedback: feedback }).eq("id", digestId);
  if (error) return { error: error.message };

  revalidatePath(`/readings/${digest.reading_assignment_id}/digest`);
  return { error: null };
}
