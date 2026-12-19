import { db } from "@/lib/db";

/** Sets the course flag from any staged module, lesson, or question, and queues a new update. */
export async function syncPendingStructuralChanges(courseId: string): Promise<void> {
  const [modules, lessons, questions, course] = await Promise.all([
    db.module.count({
      where: { courseId, OR: [{ isDraft: true }, { pendingRemoval: true }] },
    }),
    db.lesson.count({
      where: { module: { courseId }, OR: [{ isDraft: true }, { pendingRemoval: true }] },
    }),
    db.question.count({
      where: {
        quiz: { lesson: { module: { courseId } } },
        OR: [{ isDraft: true }, { pendingRemoval: true }],
      },
    }),
    db.course.findUnique({
      where: { id: courseId },
      select: { pendingStructuralChanges: true },
    }),
  ]);
  const pending = modules + lessons + questions > 0;
  await db.course.update({
    where: { id: courseId },
    data: {
      pendingStructuralChanges: pending,
      ...(pending && !course?.pendingStructuralChanges ? { submittedAt: new Date() } : {}),
    },
  });
}
