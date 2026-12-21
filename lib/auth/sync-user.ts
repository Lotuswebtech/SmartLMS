import { currentUser } from "@clerk/nextjs/server";
import type { Role } from "@prisma/client";
import { hash } from "bcryptjs";
import { db } from "@/lib/db";

const userSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  status: true,
  bio: true,
  emailVerified: true,
  deletionRequestedAt: true,
  clerkId: true,
} as const;

export type AppUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: "ACTIVE" | "SUSPENDED";
  bio: string | null;
  emailVerified: Date | null;
  deletionRequestedAt: Date | null;
};

/**
 * Ensures the signed-in Clerk user has a matching Prisma User row (roles live in DB).
 */
export async function syncCurrentAppUser(): Promise<AppUser | null> {
  const clerkUser = await currentUser();
  if (!clerkUser) {
    return null;
  }

  const email = clerkUser.emailAddresses.find((item) => item.id === clerkUser.primaryEmailAddressId)?.emailAddress
    ?? clerkUser.emailAddresses[0]?.emailAddress;
  if (!email) {
    return null;
  }
  const normalizedEmail = email.trim().toLowerCase();
  const name =
    [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ").trim() ||
    clerkUser.username ||
    normalizedEmail.split("@")[0] ||
    "Learner";
  const emailVerified = clerkUser.emailAddresses.some(
    (item) => item.id === clerkUser.primaryEmailAddressId && item.verification?.status === "verified",
  )
    ? new Date()
    : null;

  const byClerk = await db.user.findUnique({
    where: { clerkId: clerkUser.id },
    select: userSelect,
  });
  if (byClerk) {
    if (byClerk.status === "SUSPENDED") {
      return null;
    }
    if (byClerk.name !== name || (emailVerified && !byClerk.emailVerified)) {
      return db.user.update({
        where: { id: byClerk.id },
        data: {
          name,
          emailVerified: emailVerified ?? byClerk.emailVerified,
          lastLoginAt: new Date(),
        },
        select: userSelect,
      });
    }
    await db.user.update({
      where: { id: byClerk.id },
      data: { lastLoginAt: new Date() },
    });
    return byClerk;
  }

  const existing = await db.user.findUnique({
    where: { email: normalizedEmail },
    select: userSelect,
  });
  if (existing) {
    if (existing.status === "SUSPENDED") {
      return null;
    }
    return db.user.update({
      where: { id: existing.id },
      data: {
        clerkId: clerkUser.id,
        name,
        emailVerified: emailVerified ?? existing.emailVerified ?? new Date(),
        lastLoginAt: new Date(),
      },
      select: userSelect,
    });
  }

  const pendingInvite = await db.invitation.findFirst({
    where: {
      email: normalizedEmail,
      status: "SENT",
      expiresAt: { gt: new Date() },
    },
    select: { id: true },
  });

  const placeholderHash = await hash(`clerk:${clerkUser.id}`, 10);
  const created = await db.user.create({
    data: {
      clerkId: clerkUser.id,
      email: normalizedEmail,
      name,
      passwordHash: placeholderHash,
      role: pendingInvite ? "TEACHER" : "STUDENT",
      emailVerified: emailVerified ?? new Date(),
      lastLoginAt: new Date(),
    },
    select: userSelect,
  });

  if (pendingInvite) {
    await db.invitation.update({
      where: { id: pendingInvite.id },
      data: { status: "ACCEPTED" },
    });
  }

  return created;
}
