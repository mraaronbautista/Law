import type { SupabaseClient } from "@supabase/supabase-js";
import { findCaseOpinion } from "@/lib/courtlistener";
import type { Database } from "@/types/database";

type ReadingRow = Database["public"]["Tables"]["reading_assignments"]["Row"];

/** For a case-type reading, fetch its opinion text from CourtListener (public domain) and cache it on the row. No-op if already resolved. */
export async function resolveCaseReading(
  supabase: SupabaseClient<Database>,
  reading: ReadingRow,
): Promise<ReadingRow> {
  if (reading.type !== "case" || reading.status === "case_found") return reading;

  const opinion = await findCaseOpinion(reading.citation || reading.title);
  if (!opinion) return reading;

  const resolved: ReadingRow = {
    ...reading,
    status: "case_found",
    resolved_text: opinion.plainText,
    resolved_source_url: opinion.absoluteUrl,
  };

  // Cache the result for next time. Only the class owner can write (RLS); if
  // the linked partner is the one viewing, this silently no-ops and we still
  // render the freshly-fetched text below.
  await supabase
    .from("reading_assignments")
    .update({
      status: resolved.status,
      resolved_text: resolved.resolved_text,
      resolved_source_url: resolved.resolved_source_url,
    })
    .eq("id", reading.id);

  return resolved;
}

export function getBookSearchLinks(title: string) {
  const q = encodeURIComponent(title);
  return [
    { label: "Search Google Books", url: `https://www.google.com/search?tbm=bks&q=${q}` },
    { label: "Search WorldCat (library editions)", url: `https://search.worldcat.org/search?q=${q}` },
    { label: "Search Amazon", url: `https://www.amazon.com/s?k=${q}&i=stripbooks` },
  ];
}
