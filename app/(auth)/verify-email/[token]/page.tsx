import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { hashToken, tokenIsExpired } from "@/lib/auth/tokens";

export default function VerifyEmailPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense fallback={<p className="px-4 py-16">Checking the link…</p>}>
      <VerifyEmailBody params={params} />
    </Suspense>
  );
}

async function VerifyEmailBody({ params }: { params: Promise<{ token: string }> }) {
  await connection();
  const { token } = await params;
  const record = await db.emailVerificationToken.findUnique({
    where: { tokenHash: hashToken(token) },
  });

  let verified = false;
  if (record && !tokenIsExpired(record.expiresAt, new Date())) {
    const claimed = await db.emailVerificationToken.updateMany({
      where: { id: record.id, usedAt: null },
      data: { usedAt: new Date() },
    });
    if (claimed.count === 1) {
      await db.user.update({
        where: { id: record.userId },
        data: { emailVerified: new Date() },
      });
      verified = true;
    }
  }

  return (
    <section className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Email verification</h1>
      {verified ? (
        <p>
          Your email is verified.{" "}
          <Link className="underline" href="/dashboard">
            Go to your dashboard
          </Link>
        </p>
      ) : (
        <p>This link has expired. Sign in and resend the verification email from your dashboard.</p>
      )}
    </section>
  );
}
