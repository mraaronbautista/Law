"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/actions/auth";

export async function createClass(formData: FormData): Promise<ActionResult> {
  const name = String(formData.get("name") ?? "").trim();
  const professor = String(formData.get("professor") ?? "").trim() || null;
  const term = String(formData.get("term") ?? "").trim() || null;
  if (!name) return { error: "Class name is required." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  const { data, error } = await supabase
    .from("classes")
    .insert({ owner_id: user.id, name, professor, term })
    .select("id")
    .single();

  if (error) return { error: error.message };

  revalidatePath("/dashboard");
  redirect(`/syllabi/upload?classId=${data.id}`);
}
