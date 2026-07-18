"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { extractText } from "@/lib/extract-text";
import { parseSyllabus } from "@/lib/claude";
import type { ActionResult } from "@/lib/actions/auth";

export async function uploadSyllabus(formData: FormData): Promise<ActionResult> {
  const classId = String(formData.get("classId") ?? "");
  const file = formData.get("file");
  if (!classId) return { error: "Choose a class first." };
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a syllabus file." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  // Confirms the caller owns this class (RLS would also block the insert below,
  // but we want a clean error message instead of a silent failure).
  const { data: klass } = await supabase
    .from("classes")
    .select("id")
    .eq("id", classId)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (!klass) return { error: "That class wasn't found." };

  let rawText: string;
  try {
    rawText = await extractText(file);
  } catch {
    return { error: "Couldn't read that file. Try a PDF, DOCX, or plain text export." };
  }
  if (!rawText.trim()) {
    return { error: "That file appears to be empty or unreadable (e.g. a scanned image PDF)." };
  }

  const storagePath = `${user.id}/${classId}/${Date.now()}-${file.name}`;
  const { error: uploadError } = await supabase.storage
    .from("syllabi")
    .upload(storagePath, file, { contentType: file.type || "application/octet-stream" });
  if (uploadError) return { error: uploadError.message };

  const { data: syllabus, error: insertError } = await supabase
    .from("syllabi")
    .insert({ class_id: classId, storage_path: storagePath, raw_text: rawText })
    .select("id")
    .single();
  if (insertError) return { error: insertError.message };

  let readings;
  try {
    readings = await parseSyllabus(rawText);
  } catch {
    return {
      error:
        "Uploaded, but the reading extraction failed. You can retry from the class page, or add readings manually.",
    };
  }

  if (readings.length > 0) {
    const { error: readingsError } = await supabase.from("reading_assignments").insert(
      readings.map((r) => ({
        class_id: classId,
        syllabus_id: syllabus.id,
        due_date: r.due_date,
        type: r.type,
        title: r.title,
        citation: r.citation,
        page_range: r.page_range,
      })),
    );
    if (readingsError) return { error: readingsError.message };
  }

  await supabase.from("syllabi").update({ parsed_json: readings }).eq("id", syllabus.id);

  revalidatePath("/dashboard");
  redirect("/dashboard");
}
