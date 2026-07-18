import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-4">
      <div>
        <h1 className="text-2xl font-semibold">Welcome back</h1>
        <p className="text-sm text-black/60 dark:text-white/60">
          Sign in to your 1L Companion account.
        </p>
      </div>
      <Suspense>
        <LoginForm />
      </Suspense>
      <p className="text-sm text-black/60 dark:text-white/60">
        No account yet?{" "}
        <Link href="/signup" className="underline">
          Sign up
        </Link>
      </p>
    </main>
  );
}
