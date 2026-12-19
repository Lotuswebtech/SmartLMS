import { Suspense } from "react";
import { connection } from "next/server";
import { SignupForm } from "@/components/auth/signup-form";
import { safeNextPath } from "@/lib/auth/session-lifetime";

export default function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <Suspense fallback={<p className="px-4 py-16">Loading…</p>}>
      <SignupBody searchParams={searchParams} />
    </Suspense>
  );
}

async function SignupBody({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  await connection();
  const params = await searchParams;
  const nextPath = params.next ? safeNextPath(params.next) : undefined;

  return (
    <section className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Sign up</h1>
      <SignupForm nextPath={nextPath} />
    </section>
  );
}
