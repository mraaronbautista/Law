import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserContext } from "@/lib/data/profile";

interface DigestRow {
  id: string;
  reading_assignment_id: string | null;
  content: string;
  ai_feedback: string | null;
  updated_at: string;
  user_id: string;
  reading_assignments: { title: string } | null;
}

export default async function DigestsPage() {
  const ctx = await getCurrentUserContext();
  if (!ctx) return null;

  const supabase = await createClient();
  const { data } = await supabase
    .from("digests")
    .select("id, reading_assignment_id, content, ai_feedback, updated_at, user_id, reading_assignments(title)")
    .order("updated_at", { ascending: false });

  const digests = (data ?? []) as unknown as DigestRow[];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Case digests</h1>
        <p className="text-sm text-black/60 dark:text-white/60">
          Write a digest from any case&apos;s reading page — type it fresh or paste one you
          already wrote, then get feedback against the actual case text.
        </p>
      </div>

      {digests.length === 0 && (
        <p className="text-sm text-black/60 dark:text-white/60">
          No digests yet. Open a case from your{" "}
          <Link href="/dashboard" className="underline">
            dashboard
          </Link>{" "}
          and click &quot;Write a digest.&quot;
        </p>
      )}

      <ul className="flex flex-col gap-2">
        {digests.map((d) => (
          <li key={d.id}>
            <Link
              href={`/readings/${d.reading_assignment_id}/digest?digestId=${d.id}`}
              className="flex items-center justify-between gap-4 rounded-lg border border-black/10 px-4 py-3 hover:bg-black/[.02] dark:border-white/10 dark:hover:bg-white/[.03]"
            >
              <div>
                <p className="font-medium">{d.reading_assignments?.title ?? "Untitled reading"}</p>
                <p className="text-sm text-black/60 dark:text-white/60">
                  {d.user_id === ctx.userId ? "You" : ctx.partnerProfile?.display_name || "Partner"}
                  {" · "}
                  updated {new Date(d.updated_at).toLocaleDateString()}
                </p>
              </div>
              <span className="text-xs text-black/50 dark:text-white/50">
                {d.ai_feedback ? "Feedback ready" : "No feedback yet"}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
