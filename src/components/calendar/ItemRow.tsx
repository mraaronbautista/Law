import Link from "next/link";
import type { CalendarItem } from "@/lib/calendar";
import { ownerColor, EVENT_TYPE_COLOR, EVENT_TYPE_LABEL } from "@/lib/calendarColors";
import { HabitCheckbox } from "@/components/calendar/HabitCheckbox";

export function ItemRow({
  item,
  userId,
  ownerLabel,
}: {
  item: CalendarItem;
  userId: string;
  ownerLabel: string;
}) {
  const dotColor =
    item.kind === "event" && item.eventType ? EVENT_TYPE_COLOR[item.eventType] : ownerColor(item.ownerId, userId);

  const content = (
    <div className="flex items-center gap-3 rounded-lg border border-black/10 px-3 py-2 dark:border-white/10">
      {item.kind === "habit" ? (
        <HabitCheckbox
          habitId={item.rawId}
          date={item.date}
          completed={item.habitCompleted ?? false}
          disabled={item.ownerId !== userId}
        />
      ) : (
        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: dotColor }} />
      )}
      <span
        className="shrink-0 rounded-full px-2 py-0.5 text-xs font-medium text-white"
        style={{ background: ownerColor(item.ownerId, userId) }}
      >
        {ownerLabel}
      </span>
      <span className="min-w-0 flex-1 truncate text-sm">{item.title}</span>
      {item.kind === "event" && item.eventType && item.eventType !== "other" && (
        <span className="shrink-0 text-xs text-black/50 dark:text-white/50">
          {EVENT_TYPE_LABEL[item.eventType]}
        </span>
      )}
      {item.time && <span className="shrink-0 text-xs text-black/50 dark:text-white/50">{item.time}</span>}
      {item.subtitle && item.kind === "reading" && (
        <span className="shrink-0 text-xs text-black/50 dark:text-white/50">{item.subtitle}</span>
      )}
    </div>
  );

  if (item.href) {
    return (
      <Link href={item.href} className="block hover:bg-black/[.02] dark:hover:bg-white/[.03]">
        {content}
      </Link>
    );
  }
  return content;
}
