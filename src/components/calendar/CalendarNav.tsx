"use client";

import { useRouter } from "next/navigation";
import { toDateStr, todayStr } from "@/lib/calendar";

type View = "day" | "week" | "month";
type Who = "both" | "mine" | "partner";

export function CalendarNav({
  view,
  date,
  who,
  partnerName,
}: {
  view: View;
  date: string; // YYYY-MM-DD
  who: Who;
  partnerName: string | null;
}) {
  const router = useRouter();

  function go(nextView: View, nextDate: string, nextWho: Who) {
    router.push(`/calendar?view=${nextView}&date=${nextDate}&who=${nextWho}`);
  }

  function shift(amount: number) {
    const d = new Date(`${date}T00:00:00`);
    if (view === "day") d.setDate(d.getDate() + amount);
    else if (view === "week") d.setDate(d.getDate() + amount * 7);
    else d.setMonth(d.getMonth() + amount);
    go(view, toDateStr(d), who);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => shift(-1)}
            aria-label="Previous"
            className="rounded-md border border-black/10 px-2.5 py-1.5 text-sm dark:border-white/15"
          >
            &lsaquo;
          </button>
          <button
            type="button"
            onClick={() => shift(1)}
            aria-label="Next"
            className="rounded-md border border-black/10 px-2.5 py-1.5 text-sm dark:border-white/15"
          >
            &rsaquo;
          </button>
          <button
            type="button"
            onClick={() => go(view, todayStr(), who)}
            className="rounded-md border border-black/10 px-3 py-1.5 text-sm dark:border-white/15"
          >
            Today
          </button>
        </div>

        {partnerName && (
          <select
            value={who}
            onChange={(e) => go(view, date, e.target.value as Who)}
            className="rounded-md border border-black/10 bg-white px-2 py-1.5 text-sm dark:border-white/15 dark:bg-black/20"
          >
            <option value="both">Both</option>
            <option value="mine">Mine</option>
            <option value="partner">{partnerName}</option>
          </select>
        )}
      </div>

      <div className="flex gap-1 rounded-lg border border-black/10 p-1 dark:border-white/15">
        {(["day", "week", "month"] as const).map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => go(v, date, who)}
            className={`flex-1 rounded-md py-1.5 text-sm font-medium capitalize ${
              v === view
                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                : "text-black/60 dark:text-white/60"
            }`}
          >
            {v}
          </button>
        ))}
      </div>
    </div>
  );
}
