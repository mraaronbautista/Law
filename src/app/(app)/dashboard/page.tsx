import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserContext } from "@/lib/data/profile";
import type { ReadingStatus, ReadingType } from "@/types/database";

type Filter = "both" | "mine" | "partner";

interface ReadingRow {
  id: string;
  due_date: string | null;
  type: ReadingType;
  title: string;
  citation: string | null;
  page_range: string | null;
  status: ReadingStatus;
  classes: { name: string; owner_id: string } | null;
}

const TYPE_LABEL: Record<ReadingType, string> = {
  case: "Case",
  book_chapter: "Book chapter",
  article: "Article",
};

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ who?: string }>;
}) {
  const ctx = await getCurrentUserContext();
  if (!ctx) return null;

  const who = ((await searchParams).who as Filter) ?? "both";
  const supabase = await createClient();

  const { data } = await supabase
    .from("reading_assignments")
    .select("id, due_date, type, title, citation, page_range, status, classes(name, owner_id)")
    .order("due_date", { ascending: true, nullsFirst: false });

  const readings = (data ?? []) as unknown as ReadingRow[];

  const filtered = readings.filter((r) => {
    if (who === "mine") return r.classes?.owner_id === ctx.userId;
    if (who === "partner") return r.classes?.owner_id === ctx.partnerProfile?.id;
    return true;
  });

  const todayIso = new Date().toISOString().slice(0, 10);
  const withDate = filtered.filter((r) => r.due_date);
  const noDate = filtered.filter((r) => !r.due_date);

  const groups = new Map<string, ReadingRow[]>();
  for (const r of withDate) {
    const key = r.due_date!;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(r);
  }
  const sortedDates = Array.from(groups.keys()).sort();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">What&apos;s due</h1>
          <p className="text-sm text-black/60 dark:text-white/60">
            Every reading pulled from your uploaded syllabi.
          </p>
        </div>
        <Link
          href="/syllabi/upload"
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white dark:bg-white dark:text-slate-900"
        >
          Upload syllabus
        </Link>
      </div>

      {ctx.partnerProfile && (
        <div className="flex gap-2 text-sm">
          <FilterLink who="both" current={who}>
            Both
          </FilterLink>
          <FilterLink who="mine" current={who}>
            Mine
          </FilterLink>
          <FilterLink who="partner" current={who}>
            {ctx.partnerProfile.display_name || "Partner"}
          </FilterLink>
        </div>
      )}

      {filtered.length === 0 && (
        <p className="text-sm text-black/60 dark:text-white/60">
          Nothing here yet.{" "}
          <Link href="/classes/new" className="underline">
            Add a class
          </Link>{" "}
          and upload its syllabus to get started.
        </p>
      )}

      {sortedDates.map((date) => (
        <section key={date} className="flex flex-col gap-2">
          <h2 className="text-sm font-medium text-black/60 dark:text-white/60">
            {formatDate(date)} {date < todayIso ? "· past" : date === todayIso ? "· today" : ""}
          </h2>
          <ul className="flex flex-col gap-2">
            {groups.get(date)!.map((r) => (
              <ReadingCard key={r.id} reading={r} />
            ))}
          </ul>
        </section>
      ))}

      {noDate.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-medium text-black/60 dark:text-white/60">No date given</h2>
          <ul className="flex flex-col gap-2">
            {noDate.map((r) => (
              <ReadingCard key={r.id} reading={r} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function FilterLink({
  who,
  current,
  children,
}: {
  who: Filter;
  current: Filter;
  children: React.ReactNode;
}) {
  const active = who === current;
  return (
    <Link
      href={`/dashboard?who=${who}`}
      className={`rounded-full px-3 py-1 ${
        active
          ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
          : "border border-black/10 dark:border-white/15"
      }`}
    >
      {children}
    </Link>
  );
}

function ReadingCard({ reading }: { reading: ReadingRow }) {
  return (
    <li>
      <Link
        href={`/readings/${reading.id}`}
        className="flex items-center justify-between gap-4 rounded-lg border border-black/10 px-4 py-3 hover:bg-black/[.02] dark:border-white/10 dark:hover:bg-white/[.03]"
      >
        <div>
          <p className="font-medium">{reading.title}</p>
          <p className="text-sm text-black/60 dark:text-white/60">
            {reading.classes?.name} · {TYPE_LABEL[reading.type]}
            {reading.page_range ? ` · ${reading.page_range}` : ""}
          </p>
        </div>
        <StatusBadge status={reading.status} type={reading.type} />
      </Link>
    </li>
  );
}

function StatusBadge({ status, type }: { status: ReadingStatus; type: ReadingType }) {
  if (type !== "case") {
    return <span className="text-xs text-black/50 dark:text-white/50">Find a copy →</span>;
  }
  if (status === "case_found") {
    return <span className="text-xs text-green-700 dark:text-green-400">Ready to read →</span>;
  }
  return <span className="text-xs text-black/50 dark:text-white/50">Look up case →</span>;
}

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}
