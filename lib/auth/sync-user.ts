import { currentUser } from "@clerk/nextjs/server";
import type { Role } from "@prisma/client";
import { Prisma } from "@prisma/client";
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

function asAppUser(user: {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: "ACTIVE" | "SUSPENDED";
  bio: string | null;
  emailVerified: Date | null;
  deletionRequestedAt: Date | null;
}): AppUser | null {
  if (user.status === "SUSPENDED") {
    return null;
  }
  return user;
}

/**
 * Ensures the signed-in Clerk user has a matching Prisma User row (roles live in DB).
 * Safe under parallel requests (layout + page both sync).
 */
export async function syncCurrentAppUser(): Promise<AppUser | null> {
  const clerkUser = await currentUser();
  if (!clerkUser) {
    return null;
  }

  const email =
    clerkUser.emailAddresses.find((item) => item.id === clerkUser.primaryEmailAddressId)?.emailAddress ??
    clerkUser.emailAddresses[0]?.emailAddress;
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
    const updated = await db.user.update({
      where: { id: byClerk.id },
      data: {
        name,
        email: normalizedEmail,
        emailVerified: emailVerified ?? byClerk.emailVerified,
        lastLoginAt: new Date(),
      },
      select: userSelect,
    });
    return asAppUser(updated);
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

  try {
    const user = await db.user.upsert({
      where: { email: normalizedEmail },
      create: {
        clerkId: clerkUser.id,
        email: normalizedEmail,
        name,
        passwordHash: placeholderHash,
        role: pendingInvite ? "TEACHER" : "STUDENT",
        emailVerified: emailVerified ?? new Date(),
        lastLoginAt: new Date(),
      },
      update: {
        clerkId: clerkUser.id,
        name,
        emailVerified: emailVerified ?? undefined,
        lastLoginAt: new Date(),
      },
      select: userSelect,
    });

    if (pendingInvite && user.role === "TEACHER") {
      await db.invitation.updateMany({
        where: { id: pendingInvite.id, status: "SENT" },
        data: { status: "ACCEPTED" },
      });
    }

    return asAppUser(user);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const recovered =
        (await db.user.findUnique({ where: { clerkId: clerkUser.id }, select: userSelect })) ??
        (await db.user.findUnique({ where: { email: normalizedEmail }, select: userSelect }));
      if (!recovered) {
        throw error;
      }
      const linked = await db.user.update({
        where: { id: recovered.id },
        data: {
          clerkId: clerkUser.id,
          name,
          emailVerified: emailVerified ?? recovered.emailVerified ?? new Date(),
          lastLoginAt: new Date(),
        },
        select: userSelect,
      });
      return asAppUser(linked);
    }
    throw error;
  }
}
