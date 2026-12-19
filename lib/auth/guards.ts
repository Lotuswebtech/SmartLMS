import { forbidden, redirect } from "next/navigation";
import { connection } from "next/server";
import type { Role } from "@prisma/client";
import { auth } from "@/lib/auth/config";
import { db } from "@/lib/db";
import { safeNextPath } from "@/lib/auth/session-lifetime";

export async function getCurrentUser() {
  await connection();
  const session = await auth();
  if (!session?.user?.id) {
    return null;
  }

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      bio: true,
      emailVerified: true,
      deletionRequestedAt: true,
    },
  });

  if (!user || user.status === "SUSPENDED") {
    return null;
  }

  return user;
}

export async function requireUser(nextPath = "/dashboard") {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(safeNextPath(nextPath))}`);
  }
  return user;
}

export async function requireRole(roles: Role[], nextPath: string) {
  const user = await requireUser(nextPath);
  if (!roles.includes(user.role)) {
    forbidden();
  }
  return user;
}
