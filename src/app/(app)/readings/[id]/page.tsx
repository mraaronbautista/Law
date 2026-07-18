import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { resolveCaseReading, getBookSearchLinks } from "@/lib/resolve";
import { PrintButton } from "@/components/readings/PrintButton";

export default async function ReadingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: reading } = await supabase
    .from("reading_assignments")
    .select("*, classes(name)")
    .eq("id", id)
    .maybeSingle();

  if (!reading) notFound();

  const className = (reading as { classes?: { name: string } | null }).classes?.name;
  const resolved = reading.type === "case" ? await resolveCaseReading(supabase, reading) : reading;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href="/dashboard" className="text-sm text-black/60 underline dark:text-white/60">
          &larr; Back to dashboard
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">{resolved.title}</h1>
        <p className="text-sm text-black/60 dark:text-white/60">
          {className}
          {resolved.due_date ? ` · due ${resolved.due_date}` : ""}
          {resolved.page_range ? ` · ${resolved.page_range}` : ""}
        </p>
      </div>

      {resolved.type === "case" && <CaseView reading={resolved} readingId={id} />}
      {(resolved.type === "book_chapter" || resolved.type === "article") && (
        <BookView title={resolved.title} />
      )}
    </div>
  );
}

function CaseView({
  reading,
  readingId,
}: {
  reading: { status: string; resolved_text: string | null; resolved_source_url: string | null; citation: string | null };
  readingId: string;
}) {
  if (reading.status !== "case_found" || !reading.resolved_text) {
    return (
      <div className="rounded-lg border border-black/10 p-4 text-sm dark:border-white/10">
        <p>
          Couldn&apos;t automatically find the full text for this case
          {reading.citation ? ` (${reading.citation})` : ""}. Try searching{" "}
          <a
            className="underline"
            href={`https://www.courtlistener.com/?q=${encodeURIComponent(reading.citation ?? "")}`}
            target="_blank"
            rel="noreferrer"
          >
            CourtListener
          </a>{" "}
          or{" "}
          <a
            className="underline"
            href={`https://scholar.google.com/scholar?q=${encodeURIComponent(reading.citation ?? "")}`}
            target="_blank"
            rel="noreferrer"
          >
            Google Scholar
          </a>{" "}
          directly.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <a
          href={reading.resolved_source_url ?? "#"}
          target="_blank"
          rel="noreferrer"
          className="text-sm underline"
        >
          View on CourtListener
        </a>
        <div className="flex items-center gap-3 print:hidden">
          <Link href={`/readings/${readingId}/digest`} className="text-sm underline">
            Write a digest
          </Link>
          <PrintButton />
        </div>
      </div>
      <article className="whitespace-pre-wrap rounded-lg border border-black/10 bg-white p-6 font-serif text-sm leading-relaxed dark:border-white/10 dark:bg-black/20 print:border-none">
        {reading.resolved_text}
      </article>
    </div>
  );
}

function BookView({ title }: { title: string }) {
  const links = getBookSearchLinks(title);
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-black/10 p-4 dark:border-white/10">
      <p className="text-sm text-black/70 dark:text-white/70">
        This is casebook/textbook material, which is copyrighted — we can&apos;t host or print it
        for you. Check your school&apos;s library reserve or your casebook&apos;s ebook platform
        (e.g. CasebookConnect) first; these links can help you find a copy:
      </p>
      <ul className="flex flex-col gap-1">
        {links.map((link) => (
          <li key={link.url}>
            <a href={link.url} target="_blank" rel="noreferrer" className="text-sm underline">
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
