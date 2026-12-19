import type { Role, UserStatus } from "@prisma/client";

export type AdminChange = {
  actorId: string;
  targetId: string;
  targetRole: Role;
  targetStatus: UserStatus;
  nextRole: Role;
  nextStatus: UserStatus;
  activeAdminCount: number;
};

export type AdminChangeResult = { ok: true } | { ok: false; reason: string };

/**
 * An admin cannot suspend or demote their own account.
 * At least one active admin must remain (F1.10).
 */
export function canChangeAdminAccess(change: AdminChange): AdminChangeResult {
  const wasActiveAdmin = change.targetRole === "ADMIN" && change.targetStatus === "ACTIVE";
  const staysActiveAdmin = change.nextRole === "ADMIN" && change.nextStatus === "ACTIVE";
  const removesActiveAdmin = wasActiveAdmin && !staysActiveAdmin;

  if (change.actorId === change.targetId && removesActiveAdmin) {
    return { ok: false, reason: "You cannot change your own admin access." };
  }

  if (removesActiveAdmin && change.activeAdminCount <= 1) {
    return { ok: false, reason: "There must be at least one active administrator." };
  }

  return { ok: true };
}
