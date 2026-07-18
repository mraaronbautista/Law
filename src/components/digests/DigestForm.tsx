"use client";

import { useActionState } from "react";
import { saveDigest, requestDigestFeedback } from "@/lib/actions/digests";
import type { ActionResult } from "@/lib/actions/auth";

const initialState: ActionResult = { error: null };

export function DigestForm({
  readingAssignmentId,
  initialContent,
}: {
  readingAssignmentId: string;
  initialContent: string;
}) {
  const [state, formAction, pending] = useActionState(
    async (_prev: ActionResult, formData: FormData) => saveDigest(formData),
    initialState,
  );

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="readingAssignmentId" value={readingAssignmentId} />
      <textarea
        name="content"
        required
        defaultValue={initialContent}
        rows={16}
        placeholder={
          "Write your own digest, or paste one you already wrote.\n\nFacts:\n\nIssue:\n\nHolding:\n\nReasoning:\n\nRule:"
        }
        className="rounded-md border border-black/10 bg-white px-3 py-2 font-mono text-sm leading-relaxed dark:border-white/15 dark:bg-black/20"
      />
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="w-fit rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60 dark:bg-white dark:text-slate-900"
      >
        {pending ? "Saving..." : "Save digest"}
      </button>
    </form>
  );
}

export function RequestFeedbackButton({ digestId }: { digestId: string }) {
  const [state, formAction, pending] = useActionState(
    async (_prev: ActionResult, formData: FormData) => requestDigestFeedback(formData),
    initialState,
  );

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="digestId" value={digestId} />
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="w-fit rounded-md border border-black/10 px-4 py-2 text-sm font-medium disabled:opacity-60 dark:border-white/15"
      >
        {pending ? "Reviewing..." : "Get AI feedback"}
      </button>
    </form>
  );
}
