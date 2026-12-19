import { forbidden, notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/guards";

export async function requireCourseEditor(courseId: string) {
  const user = await requireUser(`/teach/courses/${courseId}/builder`);
  if (user.role !== "ADMIN" && user.role !== "TEACHER") {
    forbidden();
  }

  const course = await db.course.findUnique({
    where: { id: courseId },
    select: { id: true, ownerId: true, status: true, slug: true, title: true },
  });
  if (!course) {
    notFound();
  }
  if (user.role !== "ADMIN" && course.ownerId !== user.id) {
    forbidden();
  }

  return { user, course };
}
