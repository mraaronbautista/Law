"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/actions/auth";

export async function createHabit(formData: FormData): Promise<ActionResult> {
  const name = String(formData.get("name") ?? "").trim();
  const days = formData.getAll("days").map((d) => Number(d));
  if (!name) return { error: "Habit name is required." };

  const daysOfWeek = days.length > 0 ? days : [0, 1, 2, 3, 4, 5, 6];

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  const { error } = await supabase
    .from("habits")
    .insert({ owner_id: user.id, name, days_of_week: daysOfWeek });

  if (error) return { error: error.message };

  revalidatePath("/calendar");
  return { error: null };
}

export async function archiveHabit(formData: FormData): Promise<ActionResult> {
  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Missing habit." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  const { error } = await supabase
    .from("habits")
    .update({ archived_at: new Date().toISOString() })
    .eq("id", id)
    .eq("owner_id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/calendar");
  return { error: null };
}

export async function toggleHabitCompletion(formData: FormData): Promise<ActionResult> {
  const habitId = String(formData.get("habitId") ?? "");
  const date = String(formData.get("date") ?? "");
  const completed = formData.get("completed") === "true";
  if (!habitId || !date) return { error: "Missing habit or date." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  // RLS scopes habits to owner-or-partner for select, but writes to
  // habit_completions require the completion's habit to be owned by the
  // caller — so a partner can see completions but not toggle them.
  if (completed) {
    const { error } = await supabase
      .from("habit_completions")
      .insert({ habit_id: habitId, completed_date: date });
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase
      .from("habit_completions")
      .delete()
      .eq("habit_id", habitId)
      .eq("completed_date", date);
    if (error) return { error: error.message };
  }

  revalidatePath("/calendar");
  return { error: null };
}
