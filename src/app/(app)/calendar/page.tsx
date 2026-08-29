import { createClient } from "@/lib/supabase/server";
import { getCurrentUserContext } from "@/lib/data/profile";
import {
  buildCalendarItems,
  groupByDate,
  getRange,
  monthWeeks,
  weekDays,
  parseDateStr,
  todayStr,
  manilaDateTimeToUtcIso,
  formatMonthLabel,
  formatDayLabel,
} from "@/lib/calendar";
import { CalendarNav } from "@/components/calendar/CalendarNav";
import { AddItemForms } from "@/components/calendar/AddItemForms";
import { DayView } from "@/components/calendar/DayView";
import { WeekView } from "@/components/calendar/WeekView";
import { MonthView } from "@/components/calendar/MonthView";

type View = "day" | "week" | "month";
type Who = "both" | "mine" | "partner";

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; date?: string; who?: string }>;
}) {
  const ctx = await getCurrentUserContext();
  if (!ctx) return null;

  const params = await searchParams;
  const view: View = params.view === "week" || params.view === "month" ? params.view : "day";
  const dateStr = params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : todayStr();
  const who: Who = params.who === "mine" || params.who === "partner" ? params.who : "both";
  const focusDate = parseDateStr(dateStr);

  const { start, end } = getRange(view, focusDate);
  const supabase = await createClient();

  const [{ data: readings }, { data: events }, { data: habits }, { data: completions }] = await Promise.all([
    supabase
      .from("reading_assignments")
      .select("id, due_date, title, type, classes(name, owner_id)")
      .gte("due_date", start)
      .lte("due_date", end),
    supabase
      .from("events")
      .select("*")
      .gte("start_at", manilaDateTimeToUtcIso(start, "00:00"))
      .lte("start_at", manilaDateTimeToUtcIso(end, "23:59")),
    supabase.from("habits").select("*").is("archived_at", null),
    supabase.from("habit_completions").select("habit_id, completed_date").gte("completed_date", start).lte("completed_date", end),
  ]);

  const allItems = buildCalendarItems({
    readings: (readings ?? []) as unknown as Parameters<typeof buildCalendarItems>[0]["readings"],
    events: events ?? [],
    habits: habits ?? [],
    completions: completions ?? [],
    rangeStart: start,
    rangeEnd: end,
  });

  const filtered = allItems.filter((item) => {
    if (who === "mine") return item.ownerId === ctx.userId;
    if (who === "partner") return item.ownerId === ctx.partnerProfile?.id;
    return true;
  });

  const itemsByDate = groupByDate(filtered);
  const ownerLabel = (ownerId: string) =>
    ownerId === ctx.userId ? "You" : ctx.partnerProfile?.display_name || "Partner";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Calendar</h1>
        <p className="text-sm text-black/60 dark:text-white/60">
          {view === "day" && formatDayLabel(focusDate)}
          {view === "week" && `Week of ${formatDayLabel(weekDays(focusDate)[0])}`}
          {view === "month" && formatMonthLabel(focusDate)}
        </p>
      </div>

      <CalendarNav view={view} date={dateStr} who={who} partnerName={ctx.partnerProfile?.display_name || null} />

      <AddItemForms />

      {view === "day" && <DayView items={itemsByDate.get(dateStr) ?? []} userId={ctx.userId} ownerLabel={ownerLabel} />}
      {view === "week" && (
        <WeekView days={weekDays(focusDate)} itemsByDate={itemsByDate} userId={ctx.userId} who={who} />
      )}
      {view === "month" && (
        <MonthView weeks={monthWeeks(focusDate)} itemsByDate={itemsByDate} userId={ctx.userId} who={who} />
      )}
    </div>
  );
}
