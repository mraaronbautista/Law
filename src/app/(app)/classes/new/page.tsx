import { CreateClassForm } from "@/components/classes/CreateClassForm";

export default function NewClassPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Add a class</h1>
        <p className="text-sm text-black/60 dark:text-white/60">
          Then you&apos;ll upload its syllabus and we&apos;ll pull out the reading schedule.
        </p>
      </div>
      <CreateClassForm />
    </div>
  );
}
