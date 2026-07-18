"use client";

import { useActionState } from "react";
import { linkPartner, unlinkPartner } from "@/lib/actions/partner";
import type { ActionResult } from "@/lib/actions/auth";

const initialState: ActionResult = { error: null };

export function LinkPartnerForm() {
  const [state, formAction, pending] = useActionState(
    async (_prev: ActionResult, formData: FormData) => linkPartner(formData),
    initialState,
  );

  return (
    <form action={formAction} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <label className="flex flex-1 flex-col gap-1 text-sm">
        Partner&apos;s email
        <input
          type="email"
          name="partnerEmail"
          required
          placeholder="them@school.edu"
          className="rounded-md border border-black/10 bg-white px-3 py-2 dark:border-white/15 dark:bg-black/20"
        />
      </label>
      <button
        type="submit"
        disabled={pending}
        className="h-fit rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60 dark:bg-white dark:text-slate-900"
      >
        {pending ? "Linking..." : "Link account"}
      </button>
      {state.error && <p className="text-sm text-red-600 sm:basis-full">{state.error}</p>}
    </form>
  );
}

export function UnlinkPartnerButton() {
  return (
    <form action={async () => { await unlinkPartner(); }}>
      <button type="submit" className="text-sm text-red-600 underline">
        Unlink partner
      </button>
    </form>
  );
}
