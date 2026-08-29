import type { EventType, HabitsRow } from "@/types/database";

export type CalendarItem = {
  id: string; // unique per rendered row (habits repeat one row per due day)
  rawId: string; // the underlying reading/event/habit id
  date: string; // YYYY-MM-DD, local to the calendar (not UTC-shifted)
  time: string | null; // "HH:MM" 24h, or null for all-day/date-only items
  title: string;
  kind: "reading" | "event" | "habit";
  href: string | null;
  ownerId: string;
  subtitle: string | null;
  eventType: EventType | null;
  allDay: boolean;
  habitCompleted?: boolean;
};

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export { WEEKDAY_LABELS };

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseDateStr(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

// Both students are in the Philippines (Asia/Manila, UTC+8 year-round, no
// DST), but the server process's *own* local timezone varies by where it
// runs (this dev box happens to be PHT; Netlify's Node runtime defaults to
// UTC) — so `new Date(...).toISOString()` plus local getters like
// `getFullYear()`/`getHours()` silently shift by up to 8 hours depending on
// deployment. These two helpers pin every UTC<->calendar-day conversion to
// a fixed +08:00 offset instead, using only UTC getters (which behave
// identically regardless of the host's local timezone setting).
const MANILA_OFFSET_MINUTES = 8 * 60;

export function toManilaDateStr(isoString: string): string {
  const shifted = new Date(new Date(isoString).getTime() + MANILA_OFFSET_MINUTES * 60000);
  return `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}`;
}

export function toManilaTimeStr(isoString: string): string {
  const shifted = new Date(new Date(isoString).getTime() + MANILA_OFFSET_MINUTES * 60000);
  return `${pad(shifted.getUTCHours())}:${pad(shifted.getUTCMinutes())}`;
}

/** Combines a plain YYYY-MM-DD date + optional HH:MM (both meant as Manila wall-clock time) into a UTC instant. */
export function manilaDateTimeToUtcIso(date: string, time: string | null): string {
  return new Date(`${date}T${time || "00:00"}:00+08:00`).toISOString();
}

export function todayStr(): string {
  return toManilaDateStr(new Date().toISOString());
}

function addDays(d: Date, days: number): Date {
  const copy = new Date(d);
  copy.setDate(copy.getDate() + days);
  return copy;
}

/** Sun-Sat week containing `date`. */
export function weekDays(date: Date): Date[] {
  const start = addDays(date, -date.getDay());
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/** Full 7-column weeks covering `date`'s month, padded with null outside the month. */
export function monthWeeks(date: Date): (Date | null)[][] {
  const year = date.getFullYear();
  const month = date.getMonth();
  const numDays = new Date(year, month + 1, 0).getDate();
  const startWeekday = new Date(year, month, 1).getDay();
  const cells: (Date | null)[] = [
    ...Array(startWeekday).fill(null),
    ...Array.from({ length: numDays }, (_, i) => new Date(year, month, i + 1)),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (Date | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

export function getRange(view: "day" | "week" | "month", focusDate: Date): { start: string; end: string } {
  if (view === "day") {
    const s = toDateStr(focusDate);
    return { start: s, end: s };
  }
  if (view === "week") {
    const days = weekDays(focusDate);
    return { start: toDateStr(days[0]), end: toDateStr(days[6]) };
  }
  const weeks = monthWeeks(focusDate);
  const flat = weeks.flat().filter((d): d is Date => d !== null);
  return { start: toDateStr(flat[0]), end: toDateStr(flat[flat.length - 1]) };
}

interface ReadingForCalendar {
  id: string;
  due_date: string | null;
  title: string;
  type: string;
  classes: { name: string; owner_id: string } | null;
}

interface EventForCalendar {
  id: string;
  owner_id: string;
  title: string;
  description: string | null;
  start_at: string;
  all_day: boolean;
  type: EventType;
}

interface HabitCompletionForCalendar {
  habit_id: string;
  completed_date: string;
}

/** Expands habits into one CalendarItem per day they're due within [rangeStart, rangeEnd]. */
export function buildCalendarItems({
  readings,
  events,
  habits,
  completions,
  rangeStart,
  rangeEnd,
}: {
  readings: ReadingForCalendar[];
  events: EventForCalendar[];
  habits: HabitsRow[];
  completions: HabitCompletionForCalendar[];
  rangeStart: string;
  rangeEnd: string;
}): CalendarItem[] {
  const items: CalendarItem[] = [];

  for (const r of readings) {
    if (!r.due_date) continue;
    items.push({
      id: `reading-${r.id}`,
      rawId: r.id,
      date: r.due_date,
      time: null,
      title: r.title,
      kind: "reading",
      href: `/readings/${r.id}`,
      ownerId: r.classes?.owner_id ?? "",
      subtitle: r.classes?.name ?? null,
      eventType: null,
      allDay: true,
    });
  }

  for (const e of events) {
    items.push({
      id: `event-${e.id}`,
      rawId: e.id,
      date: toManilaDateStr(e.start_at),
      time: e.all_day ? null : toManilaTimeStr(e.start_at),
      title: e.title,
      kind: "event",
      href: null,
      ownerId: e.owner_id,
      subtitle: e.description,
      eventType: e.type,
      allDay: e.all_day,
    });
  }

  const completedSet = new Set(completions.map((c) => `${c.habit_id}:${c.completed_date}`));
  const start = parseDateStr(rangeStart);
  const end = parseDateStr(rangeEnd);
  for (const h of habits) {
    if (h.archived_at) continue;
    for (let d = new Date(start); d <= end; d = addDays(d, 1)) {
      if (!h.days_of_week.includes(d.getDay())) continue;
      const dateStr = toDateStr(d);
      items.push({
        id: `habit-${h.id}-${dateStr}`,
        rawId: h.id,
        date: dateStr,
        time: null,
        title: h.name,
        kind: "habit",
        href: null,
        ownerId: h.owner_id,
        subtitle: null,
        eventType: null,
        allDay: true,
        habitCompleted: completedSet.has(`${h.id}:${dateStr}`),
      });
    }
  }

  return items;
}

export function groupByDate(items: CalendarItem[]): Map<string, CalendarItem[]> {
  const map = new Map<string, CalendarItem[]>();
  for (const item of items) {
    if (!map.has(item.date)) map.set(item.date, []);
    map.get(item.date)!.push(item);
  }
  for (const list of map.values()) {
    list.sort((a, b) => (a.time ?? "").localeCompare(b.time ?? ""));
  }
  return map;
}

export function formatMonthLabel(date: Date): string {
  return date.toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

export function formatDayLabel(date: Date): string {
  return date.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
}
