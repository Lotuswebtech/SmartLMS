import Link from "next/link";
import { Bell } from "lucide-react";
import { SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { Button } from "@/components/ui/button";

export function GuestLinks() {
  return (
    <>
      <SignInButton mode="modal" forceRedirectUrl="/dashboard">
        <Button variant="ghost" asChild>
          <button type="button">Log in</button>
        </Button>
      </SignInButton>
      <SignUpButton mode="modal" forceRedirectUrl="/dashboard">
        <Button asChild>
          <button type="button">Sign up</button>
        </Button>
      </SignUpButton>
    </>
  );
}

export async function AuthNav() {
  await connection();
  const { userId } = await auth();
  if (!userId) {
    return <GuestLinks />;
  }

  const user = await getCurrentUser();
  const showNotices = user?.role === "TEACHER" || user?.role === "ADMIN";
  const unread =
    showNotices && user
      ? await db.notification.count({ where: { userId: user.id, readAt: null } })
      : 0;

  return (
    <>
      {showNotices && user ? (
        <Button variant="ghost" asChild>
          <Link href="/teach/courses" aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}>
            <Bell />
            {unread > 0 ? <span>{unread}</span> : null}
          </Link>
        </Button>
      ) : null}
      <Button variant="ghost" asChild>
        <Link href="/dashboard">Dashboard</Link>
      </Button>
      <Button variant="ghost" asChild>
        <Link href="/profile">Profile</Link>
      </Button>
      <UserButton />
    </>
  );
}
