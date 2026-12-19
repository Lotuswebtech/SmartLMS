"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { notificationIdSchema } from "@/lib/validation/review";

export async function openNotificationAction(input: unknown): Promise<void> {
  const user = await requireUser("/teach/courses");
  const parsed = notificationIdSchema.safeParse(input);
  if (!parsed.success) {
    redirect("/teach/courses");
  }
  const notice = await db.notification.findFirst({
    where: { id: parsed.data.id, userId: user.id },
    select: { id: true, link: true },
  });
  if (!notice) {
    redirect("/teach/courses");
  }
  await db.notification.update({
    where: { id: notice.id },
    data: { readAt: new Date() },
  });
  revalidatePath("/teach/courses");
  redirect(notice.link || "/teach/courses");
}
