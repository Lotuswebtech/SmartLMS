"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { enrollmentIsCurrent } from "@/lib/domain/catalog";
import { lessonVisibleToStudents } from "@/lib/domain/publishing";
import { onLessonActivity } from "@/lib/services/onLessonActivity";
import { lessonIdSchema, videoPositionSchema } from "@/lib/validation/learning";

export type ProgressResult = {
  error?: string;
  recorded: boolean;
  progressPercent: number;
  completed: boolean;
  certificateJustIssued?: boolean;
  missingQuizzes?: { lessonId: string; title: string }[];
  certificateCode?: string | null;
};

async function lessonContext(lessonId: string, userId: string) {
  const lesson = await db.lesson.findUnique({
    where: { id: lessonId },
    select: {
      id: true,
      isDraft: true,
      pendingRemoval: true,
      module: {
        select: {
          isDraft: true,
          pendingRemoval: true,
          course: {
            select: {
              id: true,
              slug: true,
              status: true,
              ownerId: true,
            },
          },
        },
      },
    },
  });
  if (!lesson) {
    return null;
  }
  const course = lesson.module.course;
  const enrollment = await db.enrollment.findUnique({
    where: { userId_courseId: { userId, courseId: course.id } },
    select: { id: true, leftAt: true, status: true },
  });
  return { lesson, course, enrollment };
}

function canRecord(
  user: { id: string; role: "STUDENT" | "TEACHER" | "ADMIN" },
  course: { ownerId: string; status: string },
  enrollment: { leftAt: Date | null; status: "ACTIVE" | "COMPLETED" } | null,
  lessonVisible: boolean,
): boolean {
  if (user.role !== "STUDENT") {
    return false;
  }
  if (course.status !== "PUBLISHED" || !lessonVisible || !enrollment || !enrollmentIsCurrent(enrollment)) {
    return false;
  }
  return enrollment.status === "ACTIVE" || enrollment.status === "COMPLETED";
}

export async function markLessonOpenedAction(input: unknown): Promise<void> {
  const parsed = lessonIdSchema.safeParse(input);
  if (!parsed.success) {
    return;
  }
  const user = await requireUser("/dashboard");
  const context = await lessonContext(parsed.data.lessonId, user.id);
  if (!context) {
    return;
  }
  const visible = lessonVisibleToStudents(context.lesson, context.lesson.module);
  if (!canRecord(user, context.course, context.enrollment, visible) || !context.enrollment) {
    return;
  }
  await db.enrollment.update({
    where: { id: context.enrollment.id },
    data: { lastLessonId: context.lesson.id },
  });
}

export async function saveVideoPositionAction(input: unknown): Promise<void> {
  const parsed = videoPositionSchema.safeParse(input);
  if (!parsed.success) {
    return;
  }
  const user = await requireUser("/dashboard");
  const context = await lessonContext(parsed.data.lessonId, user.id);
  if (!context) {
    return;
  }
  const visible = lessonVisibleToStudents(context.lesson, context.lesson.module);
  if (!canRecord(user, context.course, context.enrollment, visible) || !context.enrollment) {
    return;
  }
  const existing = await db.lessonProgress.findUnique({
    where: {
      enrollmentId_lessonId: { enrollmentId: context.enrollment.id, lessonId: context.lesson.id },
    },
    select: { status: true },
  });
  await db.lessonProgress.upsert({
    where: {
      enrollmentId_lessonId: { enrollmentId: context.enrollment.id, lessonId: context.lesson.id },
    },
    create: {
      enrollmentId: context.enrollment.id,
      lessonId: context.lesson.id,
      status: "NOT_STARTED",
      lastVideoPositionSeconds: parsed.data.seconds,
    },
    update: {
      lastVideoPositionSeconds: parsed.data.seconds,
      status: existing?.status === "COMPLETED" ? "COMPLETED" : "NOT_STARTED",
    },
  });
  await db.enrollment.update({
    where: { id: context.enrollment.id },
    data: { lastLessonId: context.lesson.id },
  });
}

export async function completeLessonAction(input: unknown): Promise<ProgressResult> {
  const parsed = lessonIdSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "That lesson could not be completed.", recorded: false, progressPercent: 0, completed: false };
  }
  const user = await requireUser("/dashboard");
  const context = await lessonContext(parsed.data.lessonId, user.id);
  if (!context) {
    return { error: "That lesson could not be found.", recorded: false, progressPercent: 0, completed: false };
  }
  const visible = lessonVisibleToStudents(context.lesson, context.lesson.module);
  if (!canRecord(user, context.course, context.enrollment, visible) || !context.enrollment) {
    return { recorded: false, progressPercent: 0, completed: false };
  }

  const existing = await db.lessonProgress.findUnique({
    where: {
      enrollmentId_lessonId: { enrollmentId: context.enrollment.id, lessonId: context.lesson.id },
    },
    select: { status: true, completedAt: true },
  });
  const completedAt = existing?.status === "COMPLETED" && existing.completedAt ? existing.completedAt : new Date();
  await db.lessonProgress.upsert({
    where: {
      enrollmentId_lessonId: { enrollmentId: context.enrollment.id, lessonId: context.lesson.id },
    },
    create: {
      enrollmentId: context.enrollment.id,
      lessonId: context.lesson.id,
      status: "COMPLETED",
      completedAt,
    },
    update: { status: "COMPLETED", completedAt },
  });
  await db.enrollment.update({
    where: { id: context.enrollment.id },
    data: { lastLessonId: context.lesson.id },
  });
  const activity = await onLessonActivity(context.enrollment.id);
  revalidatePath("/dashboard");
  revalidatePath("/certificates");
  revalidatePath(`/learn/${context.course.slug}/${context.lesson.id}`);
  return {
    recorded: true,
    progressPercent: activity.progressPercent,
    completed: true,
    certificateJustIssued: activity.certificateJustIssued,
    missingQuizzes: activity.missingQuizzes,
    certificateCode: activity.certificateCode,
  };
}
