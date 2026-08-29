"use client";

import { useActionState, useState } from "react";
import { createEvent } from "@/lib/actions/events";
import { createHabit } from "@/lib/actions/habits";
import type { ActionResult } from "@/lib/actions/auth";

const initialState: ActionResult = { error: null };
const DAY_LABELS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export function AddItemForms() {
  const [tab, setTab] = useState<"event" | "habit" | null>(null);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab(tab === "event" ? null : "event")}
          className={`rounded-full px-3 py-1 text-sm ${
            tab === "event"
              ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
              : "border border-black/10 dark:border-white/15"
          }`}
        >
          + Add event
        </button>
        <button
          type="button"
          onClick={() => setTab(tab === "habit" ? null : "habit")}
          className={`rounded-full px-3 py-1 text-sm ${
            tab === "habit"
              ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
              : "border border-black/10 dark:border-white/15"
          }`}
        >
          + Add habit
        </button>
      </div>

      {tab === "event" && <NewEventForm onDone={() => setTab(null)} />}
      {tab === "habit" && <NewHabitForm onDone={() => setTab(null)} />}
    </div>
  );
}

function NewEventForm({ onDone }: { onDone: () => void }) {
  const [state, formAction, pending] = useActionState(async (_prev: ActionResult, formData: FormData) => {
    const result = await createEvent(formData);
    if (!result.error) onDone();
    return result;
  }, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-3 rounded-lg border border-black/10 p-3 dark:border-white/10">
      <input
        type="text"
        name="title"
        required
        placeholder="Title (e.g. Torts midterm)"
        className="rounded-md border border-black/10 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-black/20"
      />
      <div className="flex flex-wrap gap-2">
        <input
          type="date"
          name="date"
          required
          className="rounded-md border border-black/10 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-black/20"
        />
        <input
          type="time"
          name="time"
          className="rounded-md border border-black/10 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-black/20"
        />
        <select
          name="type"
          defaultValue="other"
          className="rounded-md border border-black/10 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-black/20"
        >
          <option value="exam">Exam</option>
          <option value="deadline">Deadline</option>
          <option value="appointment">Appointment</option>
          <option value="other">Other</option>
        </select>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="allDay" className="h-4 w-4" />
        All day
      </label>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="w-fit rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60 dark:bg-white dark:text-slate-900"
      >
        {pending ? "Adding..." : "Add event"}
      </button>
    </form>
  );
}

function NewHabitForm({ onDone }: { onDone: () => void }) {
  const [state, formAction, pending] = useActionState(async (_prev: ActionResult, formData: FormData) => {
    const result = await createHabit(formData);
    if (!result.error) onDone();
    return result;
  }, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-3 rounded-lg border border-black/10 p-3 dark:border-white/10">
      <input
        type="text"
        name="name"
        required
        placeholder="Habit (e.g. Read one case a day)"
        className="rounded-md border border-black/10 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-black/20"
      />
      <div className="flex flex-col gap-1">
        <span className="text-xs text-black/60 dark:text-white/60">Repeats on</span>
        <div className="flex gap-2">
          {DAY_LABELS.map((label, i) => (
            <label key={i} className="flex flex-col items-center gap-1 text-xs">
              <input type="checkbox" name="days" value={i} defaultChecked className="h-4 w-4" />
              {label}
            </label>
          ))}
        </div>
      </div>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="w-fit rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60 dark:bg-white dark:text-slate-900"
      >
        {pending ? "Adding..." : "Add habit"}
      </button>
    </form>
  );
}
