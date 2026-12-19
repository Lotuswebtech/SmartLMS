import type { InvitationStatus } from "@prisma/client";

export const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export type InvitationCheck = {
  status: InvitationStatus;
  expiresAt: Date;
};

/** SENT invitations past their expiry are shown as expired. The row stays SENT until someone resends or revokes it. */
export function invitationDisplayStatus(invitation: InvitationCheck, now: Date): InvitationStatus {
  if (invitation.status === "SENT" && invitation.expiresAt.getTime() <= now.getTime()) {
    return "EXPIRED";
  }
  return invitation.status;
}

export function invitationIsAcceptable(invitation: InvitationCheck, now: Date): boolean {
  return invitationDisplayStatus(invitation, now) === "SENT";
}
