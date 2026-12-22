"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { ClerkSignUp } from "@/components/auth/clerk-sign-up";

function SignupContent() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next");
  const redirectUrl = next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";

  return (
    <section className="mx-auto flex w-full max-w-md flex-col items-center gap-6 px-4 py-16">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">Create your account</h1>
      <ClerkSignUp redirectUrl={redirectUrl} />
    </section>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<p className="px-4 py-16">Loading…</p>}>
      <SignupContent />
    </Suspense>
  );
}
