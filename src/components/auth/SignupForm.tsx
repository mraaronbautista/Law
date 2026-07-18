"use client";

import { useActionState } from "react";
import { signUp, type ActionResult } from "@/lib/actions/auth";

const initialState: ActionResult = { error: null };

export function SignupForm() {
  const [state, formAction, pending] = useActionState(
    async (_prev: ActionResult, formData: FormData) => signUp(formData),
    initialState,
  );

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm">
        Name
        <input
          type="text"
          name="displayName"
          required
          className="rounded-md border border-black/10 bg-white px-3 py-2 dark:border-white/15 dark:bg-black/20"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Email
        <input
          type="email"
          name="email"
          required
          className="rounded-md border border-black/10 bg-white px-3 py-2 dark:border-white/15 dark:bg-black/20"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Password
        <input
          type="password"
          name="password"
          required
          minLength={6}
          className="rounded-md border border-black/10 bg-white px-3 py-2 dark:border-white/15 dark:bg-black/20"
        />
      </label>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60 dark:bg-white dark:text-slate-900"
      >
        {pending ? "Creating account..." : "Create account"}
      </button>
    </form>
  );
}
