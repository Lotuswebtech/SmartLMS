import { Suspense } from "react";
import { connection } from "next/server";
import { AcceptInviteForm } from "@/components/auth/accept-invite-form";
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
    <section className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Teacher invitation</h1>
      {acceptable && invitation ? (
        <AcceptInviteForm token={token} name={invitation.name ?? ""} />
      ) : (
        <p>This invitation has expired. Please contact the administrator.</p>
      )}
    </section>
  );
}
