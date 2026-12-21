import { forbidden, redirect } from "next/navigation";
import { connection } from "next/server";
import type { Role } from "@prisma/client";
import { syncCurrentAppUser, type AppUser } from "@/lib/auth/sync-user";
import { safeNextPath } from "@/lib/auth/session-lifetime";

export async function getCurrentUser(): Promise<AppUser | null> {
  await connection();
  return syncCurrentAppUser();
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
