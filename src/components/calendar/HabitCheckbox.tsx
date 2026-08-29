"use client";

import { useRef, useTransition } from "react";
import { toggleHabitCompletion } from "@/lib/actions/habits";

export function HabitCheckbox({
  habitId,
  date,
  completed,
  disabled,
}: {
  habitId: string;
  date: string;
  completed: boolean;
  disabled?: boolean;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      ref={formRef}
      action={(formData) => {
        startTransition(() => {
          toggleHabitCompletion(formData);
        });
      }}
    >
      <input type="hidden" name="habitId" value={habitId} />
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="completed" value={String(!completed)} />
      <input
        type="checkbox"
        checked={completed}
        disabled={disabled || pending}
        onChange={() => formRef.current?.requestSubmit()}
        className="h-4 w-4 rounded border-black/20 accent-slate-900 disabled:opacity-50 dark:border-white/30 dark:accent-white"
      />
    </form>
  );
}
