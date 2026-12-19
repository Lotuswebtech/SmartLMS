import { Suspense } from "react";
import { connection } from "next/server";
import { LoginForm } from "@/components/auth/login-form";
import { safeNextPath } from "@/lib/auth/session-lifetime";

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <Suspense fallback={<p className="px-4 py-16">Loading…</p>}>
      <LoginBody searchParams={searchParams} />
    </Suspense>
  );
}

async function LoginBody({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  await connection();
  const params = await searchParams;
  const nextPath = safeNextPath(params.next);

  return (
    <section className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Log in</h1>
      <LoginForm nextPath={nextPath} />
    </section>
  );
}
