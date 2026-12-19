import { db } from "@/lib/db";

/** Creates one enrollment. A second call clears leftAt and keeps progress (F2.8, F2.9). */
export async function enrollStudent(userId: string, courseId: string): Promise<void> {
  await db.enrollment.upsert({
    where: { userId_courseId: { userId, courseId } },
    create: {
      userId,
      courseId,
      status: "ACTIVE",
      progressPercent: 0,
    },
    update: { leftAt: null },
  });
}
