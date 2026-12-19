import Link from "next/link";
import { Bell } from "lucide-react";
import { connection } from "next/server";
import { auth } from "@/lib/auth/config";
import { logoutAction } from "@/lib/auth/actions";
import { db } from "@/lib/db";
import { Button } from "@/components/ui/button";

export function GuestLinks() {
  return (
    <>
      <Button variant="ghost" asChild>
        <Link href="/login">Log in</Link>
      </Button>
      <Button asChild>
        <Link href="/signup">Sign up</Link>
      </Button>
    </>
  );
}

export async function AuthNav() {
  await connection();
  const session = await auth();
  if (!session?.user?.id) {
    return <GuestLinks />;
  }

  const showNotices = session.user.role === "TEACHER" || session.user.role === "ADMIN";
  const unread = showNotices
    ? await db.notification.count({ where: { userId: session.user.id, readAt: null } })
    : 0;

  return (
    <>
      {showNotices ? (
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
      <form action={logoutAction}>
        <Button type="submit" variant="ghost">
          Log out
        </Button>
      </form>
    </>
  );
}
