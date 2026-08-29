"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { manilaDateTimeToUtcIso } from "@/lib/calendar";
import type { ActionResult } from "@/lib/actions/auth";
import type { EventType } from "@/types/database";

const VALID_TYPES: EventType[] = ["exam", "deadline", "appointment", "other"];

export async function createEvent(formData: FormData): Promise<ActionResult> {
  const title = String(formData.get("title") ?? "").trim();
  const date = String(formData.get("date") ?? "");
  const time = String(formData.get("time") ?? "");
  const allDay = formData.get("allDay") === "on";
  const typeInput = String(formData.get("type") ?? "other");
  const description = String(formData.get("description") ?? "").trim() || null;

  if (!title) return { error: "Title is required." };
  if (!date) return { error: "Date is required." };

  const type: EventType = VALID_TYPES.includes(typeInput as EventType)
    ? (typeInput as EventType)
    : "other";

  const startAt = manilaDateTimeToUtcIso(date, allDay ? null : time || null);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  const { error } = await supabase.from("events").insert({
    owner_id: user.id,
    title,
    description,
    start_at: startAt,
    all_day: allDay,
    type,
  });

  if (error) return { error: error.message };

  revalidatePath("/calendar");
  return { error: null };
}

export async function deleteEvent(formData: FormData): Promise<ActionResult> {
  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Missing event." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  const { error } = await supabase.from("events").delete().eq("id", id).eq("owner_id", user.id);
  if (error) return { error: error.message };

  revalidatePath("/calendar");
  return { error: null };
}
