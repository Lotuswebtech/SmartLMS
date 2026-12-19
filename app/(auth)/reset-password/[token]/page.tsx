import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { db } from "@/lib/db";
import { hashToken, tokenIsActive } from "@/lib/auth/tokens";

export default function ResetPasswordPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense fallback={<p className="px-4 py-16">Checking the link…</p>}>
      <ResetPasswordBody params={params} />
    </Suspense>
  );
}

async function ResetPasswordBody({ params }: { params: Promise<{ token: string }> }) {
  await connection();
  const { token } = await params;
  const record = await db.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(token) },
  });
  const active = record ? tokenIsActive(record.expiresAt, record.usedAt, new Date()) : false;

  return (
    <section className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Reset password</h1>
      {active ? (
        <ResetPasswordForm token={token} />
      ) : (
        <p>
          This link has expired.{" "}
          <Link className="underline" href="/forgot-password">
            Request a new one
          </Link>
        </p>
      )}
    </section>
  );
}
