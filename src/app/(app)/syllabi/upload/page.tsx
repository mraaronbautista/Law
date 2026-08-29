import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserContext } from "@/lib/data/profile";
import { UploadSyllabusForm } from "@/components/syllabi/UploadSyllabusForm";

export default async function UploadSyllabusPage({
  searchParams,
}: {
  searchParams: Promise<{ classId?: string }>;
}) {
  const { classId } = await searchParams;
  const ctx = await getCurrentUserContext();
  const supabase = await createClient();

  const { data: classes } = await supabase
    .from("classes")
    .select("id, name")
    .eq("owner_id", ctx?.userId ?? "")
    .order("name");

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Upload a syllabus</h1>
        <p className="text-sm text-black/60 dark:text-white/60">
          We&apos;ll read it and pull out every case, chapter, and article with the date it&apos;s due.
        </p>
      </div>
      {classes && classes.length > 0 ? (
        <UploadSyllabusForm classes={classes} defaultClassId={classId} />
      ) : (
        <p className="text-sm text-black/70 dark:text-white/70">
          You need a class first.{" "}
          <Link href="/classes/new" className="underline">
            Add one
          </Link>
          .
        </p>
      )}
    </div>
  );
}
