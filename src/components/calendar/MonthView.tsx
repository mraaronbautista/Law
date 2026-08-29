import Link from "next/link";
import { WEEKDAY_LABELS, toDateStr, todayStr, type CalendarItem } from "@/lib/calendar";
import { ownerColor, EVENT_TYPE_COLOR } from "@/lib/calendarColors";

const MAX_VISIBLE = 3;

export function MonthView({
  weeks,
  itemsByDate,
  userId,
  who,
}: {
  weeks: (Date | null)[][];
  itemsByDate: Map<string, CalendarItem[]>;
  userId: string;
  who: string;
}) {
  const today = todayStr();

  return (
    <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-black/10 bg-black/10 dark:border-white/10 dark:bg-white/10">
      {WEEKDAY_LABELS.map((label) => (
        <div
          key={label}
          className="bg-white px-2 py-1.5 text-center text-xs font-medium text-black/50 dark:bg-black/40 dark:text-white/50"
        >
          {label}
        </div>
      ))}

      {weeks.flatMap((week, weekIndex) =>
        week.map((day, col) => {
          if (!day) {
            return (
              <div key={`${weekIndex}-${col}`} className="min-h-24 bg-white/60 dark:bg-black/20 sm:min-h-28" />
            );
          }

          const dateStr = toDateStr(day);
          const dayItems = itemsByDate.get(dateStr) ?? [];
          const visible = dayItems.slice(0, MAX_VISIBLE);
          const hidden = dayItems.length - visible.length;
          const isToday = dateStr === today;

          return (
            <Link
              key={dateStr}
              href={`/calendar?view=day&date=${dateStr}&who=${who}`}
              className="flex min-h-24 flex-col gap-1 bg-white p-1.5 hover:bg-black/[.02] dark:bg-black/40 dark:hover:bg-white/[.05] sm:min-h-28"
            >
              <span
                className={`w-fit rounded-full px-1.5 text-xs font-medium ${
                  isToday ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" : ""
                }`}
              >
                {day.getDate()}
              </span>
              <div className="flex flex-col gap-0.5">
                {visible.map((item) => (
                  <div key={item.id} className="flex items-center gap-1 truncate text-[11px] leading-tight">
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{
                        background:
                          item.kind === "event" && item.eventType
                            ? EVENT_TYPE_COLOR[item.eventType]
                            : ownerColor(item.ownerId, userId),
                      }}
                    />
                    <span className="truncate">{item.title}</span>
                  </div>
                ))}
                {hidden > 0 && (
                  <span className="text-[11px] text-black/50 dark:text-white/50">{hidden} more</span>
                )}
              </div>
            </Link>
          );
        }),
      )}
    </div>
  );
}
