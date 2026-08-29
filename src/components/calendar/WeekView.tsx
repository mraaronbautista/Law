import Link from "next/link";
import { WEEKDAY_LABELS, toDateStr, todayStr, type CalendarItem } from "@/lib/calendar";
import { ownerColor, EVENT_TYPE_COLOR } from "@/lib/calendarColors";

export function WeekView({
  days,
  itemsByDate,
  userId,
  who,
}: {
  days: Date[];
  itemsByDate: Map<string, CalendarItem[]>;
  userId: string;
  who: string;
}) {
  const today = todayStr();

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-7">
      {days.map((day, i) => {
        const dateStr = toDateStr(day);
        const dayItems = itemsByDate.get(dateStr) ?? [];
        const isToday = dateStr === today;

        return (
          <Link
            key={dateStr}
            href={`/calendar?view=day&date=${dateStr}&who=${who}`}
            className={`flex flex-col gap-2 rounded-lg border p-2 hover:bg-black/[.02] dark:hover:bg-white/[.03] ${
              isToday ? "border-slate-900 dark:border-white" : "border-black/10 dark:border-white/10"
            }`}
          >
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-black/50 dark:text-white/50">{WEEKDAY_LABELS[i]}</span>
              <span className={`text-sm font-medium ${isToday ? "text-slate-900 dark:text-white" : ""}`}>
                {day.getDate()}
              </span>
            </div>
            <div className="flex flex-col gap-1">
              {dayItems.slice(0, 5).map((item) => (
                <div key={item.id} className="flex items-center gap-1.5 truncate text-xs">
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
              {dayItems.length > 5 && (
                <span className="text-xs text-black/50 dark:text-white/50">{dayItems.length - 5} more</span>
              )}
            </div>
          </Link>
        );
      })}
    </div>
  );
}
