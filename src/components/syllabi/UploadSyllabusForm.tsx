"use client";

import { useActionState } from "react";
import { uploadSyllabus } from "@/lib/actions/syllabi";
import type { ActionResult } from "@/lib/actions/auth";

const initialState: ActionResult = { error: null };

interface ClassOption {
  id: string;
  name: string;
}

export function UploadSyllabusForm({
  classes,
  defaultClassId,
}: {
  classes: ClassOption[];
  defaultClassId?: string;
}) {
  const [state, formAction, pending] = useActionState(
    async (_prev: ActionResult, formData: FormData) => uploadSyllabus(formData),
    initialState,
  );

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm">
        Class
        <select
          name="classId"
          required
          defaultValue={defaultClassId}
          className="rounded-md border border-black/10 bg-white px-3 py-2 dark:border-white/15 dark:bg-black/20"
        >
          <option value="" disabled>
            Choose a class
          </option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Syllabus file (PDF, DOCX, or text)
        <input
          type="file"
          name="file"
          required
          accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
          className="rounded-md border border-black/10 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-black/20"
        />
      </label>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button
        type="submit"
        disabled={pending || classes.length === 0}
        className="w-fit rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60 dark:bg-white dark:text-slate-900"
      >
        {pending ? "Uploading & reading syllabus..." : "Upload & extract readings"}
      </button>
    </form>
  );
}
