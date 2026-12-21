import { Suspense } from "react";
import { SignUp } from "@clerk/nextjs";
import { connection } from "next/server";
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
      <SignUp
        routing="hash"
        forceRedirectUrl={nextPath}
        signInUrl="/login"
        appearance={{
          elements: {
            rootBox: "mx-auto w-full",
            card: "shadow-none border border-border/80",
          },
        }}
      />
    </section>
  );
}
