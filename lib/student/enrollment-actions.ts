"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { leaveCourseSchema } from "@/lib/validation/catalog";

type LeaveResult = { error?: string };

export async function leaveCourseAction(input: unknown): Promise<LeaveResult> {
  const parsed = leaveCourseSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "Choose a course to leave." };
  }

  const user = await requireRole(["STUDENT"], "/dashboard");
  const enrollment = await db.enrollment.findUnique({
    where: { userId_courseId: { userId: user.id, courseId: parsed.data.courseId } },
    select: { id: true, leftAt: true, course: { select: { slug: true } } },
  });
  if (!enrollment || enrollment.leftAt) {
    return { error: "You are not enrolled in this course." };
  }

  await db.enrollment.update({
    where: { id: enrollment.id },
    data: { leftAt: new Date() },
  });
  revalidatePath("/dashboard");
  revalidatePath(`/courses/${enrollment.course.slug}`);
  revalidatePath(`/learn/${enrollment.course.slug}`);
  return {};
}
