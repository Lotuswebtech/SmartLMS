import { InvitationActions } from "@/components/admin/invitation-actions";
import { InviteTeacherDialog } from "@/components/admin/invite-teacher-dialog";
import { LocalDate } from "@/components/local-date";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { db } from "@/lib/db";
import { invitationDisplayStatus } from "@/lib/domain/invitation";

export const instant = false;

export default async function InvitationsPage() {
  const invitations = await db.invitation.findMany({
    orderBy: { createdAt: "desc" },
    include: { invitedBy: { select: { name: true } } },
  });
  const now = new Date();

  return (
    <section className="flex flex-col gap-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">Invitations</h1>
        <InviteTeacherDialog />
      </div>
      {invitations.length === 0 ? (
        <p>No invitations yet. Invite a teacher to get started.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Email</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Invited by</TableHead>
              <TableHead>Sent</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invitations.map((invitation) => {
              const status = invitationDisplayStatus(invitation, now);
              return (
                <TableRow key={invitation.id}>
                  <TableCell>{invitation.email}</TableCell>
                  <TableCell>
                    <Badge variant={status === "SENT" ? "secondary" : "outline"}>
                      {status.charAt(0) + status.slice(1).toLowerCase()}
                    </Badge>
                  </TableCell>
                  <TableCell>{invitation.invitedBy.name}</TableCell>
                  <TableCell>
                    <LocalDate value={invitation.createdAt.toISOString()} />
                  </TableCell>
                  <TableCell>
                    {invitation.status === "SENT" ? (
                      <InvitationActions invitationId={invitation.id} />
                    ) : (
                      <>—</>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </section>
  );
}
