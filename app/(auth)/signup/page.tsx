import { Suspense } from "react";
import { connection } from "next/server";
import { ClerkSignUp } from "@/components/auth/clerk-sign-up";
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
  const nextPath = safeNextPath(params.next);

  return (
    <section className="mx-auto flex w-full max-w-md flex-col items-center gap-6 px-4 py-16">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">Create your account</h1>
      <ClerkSignUp redirectUrl={nextPath} />
    </section>
  );
}
