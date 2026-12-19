"use server";

import { hash } from "bcryptjs";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { AuthError } from "next-auth";
import { Prisma } from "@prisma/client";
import { signIn } from "@/lib/auth/config";
import { requireRole, requireUser } from "@/lib/auth/guards";
import { ACTIVITY_COOKIE, IDLE_MAX_AGE_SECONDS } from "@/lib/auth/session-lifetime";
import { createRawToken, hashToken } from "@/lib/auth/tokens";
import { logAudit } from "@/lib/audit";
import { db } from "@/lib/db";
import { canChangeAdminAccess } from "@/lib/domain/admin-users";
import { INVITE_TTL_MS, invitationIsAcceptable } from "@/lib/domain/invitation";
import { sendEmail, sendPlainEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { getSettings } from "@/lib/settings";
import {
  acceptInviteSchema,
  changeRoleSchema,
  invitationIdSchema,
  inviteTeacherSchema,
  setStatusSchema,
  userIdSchema,
} from "@/lib/validation/admin";

export type ActionResult = { error?: string };

class ActionError extends Error {}

function isRedirectError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    String((error as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")
  );
}

function actionError(error: unknown): string | null {
  return error instanceof ActionError ? error.message : null;
}

export async function changeRoleAction(input: unknown): Promise<ActionResult> {
  const actor = await requireRole(["ADMIN"], "/admin/users");
  const parsed = changeRoleSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  }

  try {
    await db.$transaction(async (tx) => {
      const target = await tx.user.findUnique({
        where: { id: parsed.data.userId },
        select: { id: true, role: true, status: true },
      });
      if (!target) {
        throw new ActionError("That user was not found.");
      }
      if (target.role === parsed.data.role) {
        return;
      }
      const activeAdminCount = await tx.user.count({
        where: { role: "ADMIN", status: "ACTIVE" },
      });
      const decision = canChangeAdminAccess({
        actorId: actor.id,
        targetId: target.id,
        targetRole: target.role,
        targetStatus: target.status,
        nextRole: parsed.data.role,
        nextStatus: target.status,
        activeAdminCount,
      });
      if (!decision.ok) {
        throw new ActionError(decision.reason);
      }
      await tx.user.update({
        where: { id: target.id },
        data: { role: parsed.data.role, sessionVersion: { increment: 1 } },
      });
      await logAudit(
        {
          actorId: actor.id,
          action: "user.role_changed",
          objectType: "User",
          objectId: target.id,
          metadata: { from: target.role, to: parsed.data.role },
        },
        tx,
      );
    });
  } catch (error) {
    const text = actionError(error);
    if (text) {
      return { error: text };
    }
    throw error;
  }

  revalidatePath("/admin/users");
  return {};
}

export async function setStatusAction(input: unknown): Promise<ActionResult> {
  const actor = await requireRole(["ADMIN"], "/admin/users");
  const parsed = setStatusSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  }

  try {
    await db.$transaction(async (tx) => {
      const target = await tx.user.findUnique({
        where: { id: parsed.data.userId },
        select: { id: true, role: true, status: true },
      });
      if (!target) {
        throw new ActionError("That user was not found.");
      }
      if (target.status === parsed.data.status) {
        return;
      }
      const activeAdminCount = await tx.user.count({
        where: { role: "ADMIN", status: "ACTIVE" },
      });
      const decision = canChangeAdminAccess({
        actorId: actor.id,
        targetId: target.id,
        targetRole: target.role,
        targetStatus: target.status,
        nextRole: target.role,
        nextStatus: parsed.data.status,
        activeAdminCount,
      });
      if (!decision.ok) {
        throw new ActionError(decision.reason);
      }
      await tx.user.update({
        where: { id: target.id },
        data: {
          status: parsed.data.status,
          sessionVersion: parsed.data.status === "SUSPENDED" ? { increment: 1 } : undefined,
        },
      });
      await logAudit(
        {
          actorId: actor.id,
          action: parsed.data.status === "SUSPENDED" ? "user.suspended" : "user.reactivated",
          objectType: "User",
          objectId: target.id,
        },
        tx,
      );
    });
  } catch (error) {
    const text = actionError(error);
    if (text) {
      return { error: text };
    }
    throw error;
  }

  revalidatePath("/admin/users");
  return {};
}

export async function completeDeletionAction(input: unknown): Promise<ActionResult> {
  const actor = await requireRole(["ADMIN"], "/admin/users");
  const parsed = userIdSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "That user was not found." };
  }

  try {
    await db.$transaction(async (tx) => {
      const target = await tx.user.findUnique({
        where: { id: parsed.data.userId },
        select: { id: true, role: true, status: true, deletionRequestedAt: true },
      });
      if (!target) {
        throw new ActionError("That user was not found.");
      }
      if (!target.deletionRequestedAt) {
        throw new ActionError("This person has not requested deletion.");
      }
      const activeAdminCount = await tx.user.count({
        where: { role: "ADMIN", status: "ACTIVE" },
      });
      const decision = canChangeAdminAccess({
        actorId: actor.id,
        targetId: target.id,
        targetRole: target.role,
        targetStatus: target.status,
        nextRole: target.role,
        nextStatus: "SUSPENDED",
        activeAdminCount,
      });
      if (!decision.ok) {
        throw new ActionError(decision.reason);
      }
      await tx.user.update({
        where: { id: target.id },
        data: {
          name: "Deleted user",
          email: `deleted+${target.id}@invalid`,
          passwordHash: await hash(createRawToken(), 12),
          bio: null,
          status: "SUSPENDED",
          sessionVersion: { increment: 1 },
        },
      });
      await logAudit(
        {
          actorId: actor.id,
          action: "user.deletion_completed",
          objectType: "User",
          objectId: target.id,
        },
        tx,
      );
    });
  } catch (error) {
    const text = actionError(error);
    if (text) {
      return { error: text };
    }
    throw error;
  }

  revalidatePath("/admin/users");
  return {};
}

export async function requestDeletionAction(): Promise<ActionResult> {
  const user = await requireUser("/profile");
  if (user.role === "ADMIN") {
    return { error: "Administrators cannot request deletion this way." };
  }
  if (user.deletionRequestedAt) {
    return {};
  }

  await db.user.update({
    where: { id: user.id },
    data: { deletionRequestedAt: new Date() },
  });
  const settings = await getSettings();
  await sendPlainEmail({
    to: settings.contactEmail,
    subject: "Account deletion requested",
    text: `${user.name} (${user.email}) requested account deletion. Complete it from Administration → Users.`,
  });
  revalidatePath("/profile");
  return {};
}

export async function inviteTeacherAction(input: unknown): Promise<ActionResult> {
  const actor = await requireRole(["ADMIN"], "/admin/invitations");
  const parsed = inviteTeacherSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  }

  const email = parsed.data.email.toLowerCase();
  const name = parsed.data.name?.trim() ? parsed.data.name.trim() : null;
  const existing = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) {
    return {
      error: "This email already has an account. Change their role from the users page instead.",
    };
  }
  const pending = await db.invitation.findFirst({
    where: { email, status: "SENT" },
    select: { id: true },
  });
  if (pending) {
    return { error: "An invitation is already waiting for this email. Resend it from the list." };
  }

  const raw = createRawToken();
  const invitation = await db.invitation.create({
    data: {
      email,
      name,
      tokenHash: hashToken(raw),
      expiresAt: new Date(Date.now() + INVITE_TTL_MS),
      invitedById: actor.id,
    },
  });
  await logAudit({
    actorId: actor.id,
    action: "invitation.created",
    objectType: "Invitation",
    objectId: invitation.id,
    metadata: { email },
  });
  await sendEmail({
    to: email,
    template: "teacherInvitation",
    data: { url: `${env.APP_URL}/accept-invite/${raw}`, name: name ?? "" },
  });
  revalidatePath("/admin/invitations");
  return {};
}

export async function resendInvitationAction(input: unknown): Promise<ActionResult> {
  const actor = await requireRole(["ADMIN"], "/admin/invitations");
  const parsed = invitationIdSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "That invitation was not found." };
  }

  const current = await db.invitation.findUnique({ where: { id: parsed.data.invitationId } });
  if (!current || current.status !== "SENT") {
    return { error: "Only a pending invitation can be resent." };
  }

  const raw = createRawToken();
  await db.invitation.update({
    where: { id: current.id },
    data: {
      tokenHash: hashToken(raw),
      expiresAt: new Date(Date.now() + INVITE_TTL_MS),
      status: "SENT",
    },
  });
  await logAudit({
    actorId: actor.id,
    action: "invitation.resent",
    objectType: "Invitation",
    objectId: current.id,
    metadata: { email: current.email },
  });
  await sendEmail({
    to: current.email,
    template: "teacherInvitation",
    data: { url: `${env.APP_URL}/accept-invite/${raw}`, name: current.name ?? "" },
  });
  revalidatePath("/admin/invitations");
  return {};
}

export async function revokeInvitationAction(input: unknown): Promise<ActionResult> {
  const actor = await requireRole(["ADMIN"], "/admin/invitations");
  const parsed = invitationIdSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "That invitation was not found." };
  }

  const current = await db.invitation.findUnique({ where: { id: parsed.data.invitationId } });
  if (!current || current.status !== "SENT") {
    return { error: "Only a pending invitation can be revoked." };
  }

  await db.invitation.update({
    where: { id: current.id },
    data: { status: "REVOKED" },
  });
  await logAudit({
    actorId: actor.id,
    action: "invitation.revoked",
    objectType: "Invitation",
    objectId: current.id,
    metadata: { email: current.email },
  });
  revalidatePath("/admin/invitations");
  return {};
}

export async function acceptInviteAction(input: unknown): Promise<ActionResult | void> {
  const parsed = acceptInviteSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  }

  const invitation = await db.invitation.findUnique({
    where: { tokenHash: hashToken(parsed.data.token) },
  });
  if (!invitation || !invitationIsAcceptable(invitation, new Date())) {
    return { error: "This invitation has expired. Please contact the administrator." };
  }

  const existing = await db.user.findUnique({
    where: { email: invitation.email },
    select: { id: true },
  });
  if (existing) {
    return { error: "This email already has an account. Please contact the administrator." };
  }

  try {
    await db.$transaction([
      db.user.create({
        data: {
          name: parsed.data.name,
          email: invitation.email,
          passwordHash: await hash(parsed.data.password, 12),
          role: "TEACHER",
          emailVerified: new Date(),
        },
      }),
      db.invitation.update({
        where: { id: invitation.id },
        data: { status: "ACCEPTED" },
      }),
    ]);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: "This email already has an account. Please contact the administrator." };
    }
    throw error;
  }

  const jar = await cookies();
  jar.set(ACTIVITY_COOKIE, "1", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: IDLE_MAX_AGE_SECONDS,
    secure: process.env.NODE_ENV === "production",
  });

  try {
    await signIn("credentials", {
      email: invitation.email,
      password: parsed.data.password,
      rememberMe: "false",
      redirectTo: "/teach/courses",
    });
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }
    if (error instanceof AuthError) {
      return { error: "Your account was created. Log in with your new password." };
    }
    throw error;
  }
}
