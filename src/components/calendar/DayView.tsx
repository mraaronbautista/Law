import type { CalendarItem } from "@/lib/calendar";
import { ItemRow } from "@/components/calendar/ItemRow";

export function DayView({
  items,
  userId,
  ownerLabel,
}: {
  items: CalendarItem[];
  userId: string;
  ownerLabel: (ownerId: string) => string;
}) {
  const habits = items.filter((i) => i.kind === "habit");
  const allDay = items.filter((i) => i.kind !== "habit" && i.allDay);
  const timed = items.filter((i) => i.kind !== "habit" && !i.allDay);

  if (items.length === 0) {
    return <p className="text-sm text-black/60 dark:text-white/60">Nothing scheduled for this day.</p>;
  }

  return (
    <div className="flex flex-col gap-6">
      {habits.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-black/50 dark:text-white/50">
            Habits
          </h2>
          <div className="flex flex-col gap-2">
            {habits.map((item) => (
              <ItemRow key={item.id} item={item} userId={userId} ownerLabel={ownerLabel(item.ownerId)} />
            ))}
          </div>
        </section>
      )}

      {allDay.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-black/50 dark:text-white/50">
            All day
          </h2>
          <div className="flex flex-col gap-2">
            {allDay.map((item) => (
              <ItemRow key={item.id} item={item} userId={userId} ownerLabel={ownerLabel(item.ownerId)} />
            ))}
          </div>
        </section>
      )}

      {timed.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-black/50 dark:text-white/50">
            Schedule
          </h2>
          <div className="flex flex-col gap-2">
            {timed.map((item) => (
              <ItemRow key={item.id} item={item} userId={userId} ownerLabel={ownerLabel(item.ownerId)} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
