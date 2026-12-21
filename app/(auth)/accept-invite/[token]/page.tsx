import { Suspense } from "react";
import Link from "next/link";
import { SignUp } from "@clerk/nextjs";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { invitationIsAcceptable } from "@/lib/domain/invitation";
import { hashToken } from "@/lib/auth/tokens";

export default function AcceptInvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense fallback={<p className="px-4 py-16">Checking the invitation…</p>}>
      <AcceptInviteBody params={params} />
    </Suspense>
  );
}

async function AcceptInviteBody({ params }: { params: Promise<{ token: string }> }) {
  await connection();
  const { token } = await params;
  const invitation = await db.invitation.findUnique({
    where: { tokenHash: hashToken(token) },
  });
  const acceptable = invitation ? invitationIsAcceptable(invitation, new Date()) : false;

  return (
    <section className="mx-auto flex w-full max-w-md flex-col items-center gap-6 px-4 py-16">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">Teacher invitation</h1>
      {acceptable && invitation ? (
        <>
          <p className="text-center text-sm text-muted-foreground">
            Create your account with <strong>{invitation.email}</strong> to join as a teacher.
          </p>
          <SignUp
            routing="hash"
            forceRedirectUrl="/teach/courses"
            signInUrl="/login"
            initialValues={{ emailAddress: invitation.email }}
            appearance={{
              elements: {
                rootBox: "mx-auto w-full",
                card: "shadow-none border border-border/80",
              },
            }}
          />
        </>
      ) : (
        <p>
          This invitation has expired. Please contact the administrator.{" "}
          <Link className="underline" href="/login">
            Log in
          </Link>
        </p>
      )}
    </section>
  );
}
