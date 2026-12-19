import { describe, expect, it } from "vitest";
import { canChangeAdminAccess } from "@/lib/domain/admin-users";
import { invitationDisplayStatus, invitationIsAcceptable } from "@/lib/domain/invitation";

const now = new Date("2026-12-13T00:00:00.000Z");
const future = new Date("2026-12-20T00:00:00.000Z");
const past = new Date("2026-12-12T00:00:00.000Z");

describe("invitation validity", () => {
  it("accepts a sent invitation that has not expired", () => {
    const invitation = { status: "SENT" as const, expiresAt: future };
    expect(invitationIsAcceptable(invitation, now)).toBe(true);
    expect(invitationDisplayStatus(invitation, now)).toBe("SENT");
  });

  it("treats a past sent invitation as expired", () => {
    const invitation = { status: "SENT" as const, expiresAt: past };
    expect(invitationIsAcceptable(invitation, now)).toBe(false);
    expect(invitationDisplayStatus(invitation, now)).toBe("EXPIRED");
  });

  it("rejects revoked and accepted invitations", () => {
    expect(invitationIsAcceptable({ status: "REVOKED", expiresAt: future }, now)).toBe(false);
    expect(invitationIsAcceptable({ status: "ACCEPTED", expiresAt: future }, now)).toBe(false);
    expect(invitationDisplayStatus({ status: "REVOKED", expiresAt: past }, now)).toBe("REVOKED");
  });
});

describe("last active admin", () => {
  const base = {
    actorId: "admin-a",
    targetId: "admin-b",
    targetRole: "ADMIN" as const,
    targetStatus: "ACTIVE" as const,
    nextRole: "TEACHER" as const,
    nextStatus: "ACTIVE" as const,
    activeAdminCount: 1,
  };

  it("refuses to remove the only active admin", () => {
    expect(canChangeAdminAccess(base).ok).toBe(false);
  });

  it("refuses when an admin suspends or demotes themselves, even if others remain", () => {
    const self = canChangeAdminAccess({
      ...base,
      targetId: "admin-a",
      activeAdminCount: 2,
    });
    const suspendSelf = canChangeAdminAccess({
      ...base,
      targetId: "admin-a",
      nextRole: "ADMIN",
      nextStatus: "SUSPENDED",
      activeAdminCount: 2,
    });
    expect(self.ok).toBe(false);
    expect(suspendSelf.ok).toBe(false);
  });

  it("allows demoting another admin when a second active admin remains", () => {
    expect(canChangeAdminAccess({ ...base, activeAdminCount: 2 }).ok).toBe(true);
  });

  it("allows suspending a student", () => {
    expect(
      canChangeAdminAccess({
        ...base,
        targetRole: "STUDENT",
        nextRole: "STUDENT",
        nextStatus: "SUSPENDED",
        activeAdminCount: 1,
      }).ok,
    ).toBe(true);
  });
});
