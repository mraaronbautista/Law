"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { signIn, type ActionResult } from "@/lib/actions/auth";

const initialState: ActionResult = { error: null };

export function LoginForm() {
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirectTo") ?? "/dashboard";
  const [state, formAction, pending] = useActionState(
    async (_prev: ActionResult, formData: FormData) => signIn(formData),
    initialState,
  );

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="redirectTo" value={redirectTo} />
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
          className="rounded-md border border-black/10 bg-white px-3 py-2 dark:border-white/15 dark:bg-black/20"
        />
      </label>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60 dark:bg-white dark:text-slate-900"
      >
        {pending ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}
