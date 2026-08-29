import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserContext } from "@/lib/data/profile";
import { DigestForm, RequestFeedbackButton } from "@/components/digests/DigestForm";

export default async function DigestPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ digestId?: string }>;
}) {
  const { id } = await params;
  const { digestId } = await searchParams;
  const supabase = await createClient();

  const ctx = await getCurrentUserContext();
  if (!ctx) return null;

  const { data: reading } = await supabase
    .from("reading_assignments")
    .select("id, title, type, resolved_text")
    .eq("id", id)
    .maybeSingle();
  if (!reading) notFound();

  // A specific digestId means we got here from the shared /digests list, which
  // can point at either your own digest or your linked partner's (RLS scopes
  // what's actually fetchable). Otherwise, load (or start) your own for this reading.
  const digestQuery = digestId
    ? supabase.from("digests").select("id, user_id, content, ai_feedback, updated_at").eq("id", digestId)
    : supabase
        .from("digests")
        .select("id, user_id, content, ai_feedback, updated_at")
        .eq("reading_assignment_id", id)
        .eq("user_id", ctx.userId);

  const { data: digest } = await digestQuery.maybeSingle();
  const isOwner = !digest || digest.user_id === ctx.userId;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href={`/readings/${id}`}
          className="text-sm text-black/60 underline dark:text-white/60"
        >
          &larr; Back to {reading.title}
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">Digest: {reading.title}</h1>
      </div>

      {isOwner ? (
        <DigestForm readingAssignmentId={id} initialContent={digest?.content ?? ""} />
      ) : (
        <div className="whitespace-pre-wrap rounded-lg border border-black/10 bg-white p-4 font-mono text-sm leading-relaxed dark:border-white/10 dark:bg-black/20">
          {digest?.content}
        </div>
      )}

      {digest && (
        <section className="flex flex-col gap-3 rounded-lg border border-black/10 p-4 dark:border-white/10">
          <h2 className="font-medium">AI feedback</h2>
          {!reading.resolved_text && (
            <p className="text-sm text-black/60 dark:text-white/60">
              We need the case text to give feedback —{" "}
              <Link href={`/readings/${id}`} className="underline">
                open the reading page
              </Link>{" "}
              first so we can look it up, then come back here.
            </p>
          )}
          {isOwner && reading.resolved_text && !digest.ai_feedback && (
            <RequestFeedbackButton digestId={digest.id} />
          )}
          {digest.ai_feedback && (
            <>
              <p className="whitespace-pre-wrap text-sm leading-relaxed">{digest.ai_feedback}</p>
              {isOwner && reading.resolved_text && <RequestFeedbackButton digestId={digest.id} />}
            </>
          )}
        </section>
      )}
    </div>
  );
}
