"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { ClerkSignIn } from "@/components/auth/clerk-sign-in";

function LoginContent() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next");
  const redirectUrl = next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";

  return (
    <section className="mx-auto flex w-full max-w-md flex-col items-center gap-6 px-4 py-16">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">Log in</h1>
      <ClerkSignIn redirectUrl={redirectUrl} />
    </section>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<p className="px-4 py-16">Loading…</p>}>
      <LoginContent />
    </Suspense>
  );
}
