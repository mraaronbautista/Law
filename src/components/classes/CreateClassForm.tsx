"use client";

import { useActionState } from "react";
import { createClass } from "@/lib/actions/classes";
import type { ActionResult } from "@/lib/actions/auth";

const initialState: ActionResult = { error: null };

export function CreateClassForm() {
  const [state, formAction, pending] = useActionState(
    async (_prev: ActionResult, formData: FormData) => createClass(formData),
    initialState,
  );

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm">
        Class name
        <input
          type="text"
          name="name"
          required
          placeholder="Contracts"
          className="rounded-md border border-black/10 bg-white px-3 py-2 dark:border-white/15 dark:bg-black/20"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Professor
        <input
          type="text"
          name="professor"
          className="rounded-md border border-black/10 bg-white px-3 py-2 dark:border-white/15 dark:bg-black/20"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Term
        <input
          type="text"
          name="term"
          placeholder="Fall 2026"
          className="rounded-md border border-black/10 bg-white px-3 py-2 dark:border-white/15 dark:bg-black/20"
        />
      </label>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="w-fit rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60 dark:bg-white dark:text-slate-900"
      >
        {pending ? "Creating..." : "Create class & continue"}
      </button>
    </form>
  );
}
