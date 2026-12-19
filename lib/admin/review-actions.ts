"use server";

import { revalidatePath } from "next/cache";
import type { Prisma } from "@prisma/client";
import { requireRole } from "@/lib/auth/guards";
import { logAudit } from "@/lib/audit";
import { db } from "@/lib/db";
import { canTransition, type CourseStatusName } from "@/lib/domain/course-status";
import { env } from "@/lib/env";
import { notifyUser } from "@/lib/notifications";
import { reassignCourseSchema, requestChangesSchema, reviewCourseSchema } from "@/lib/validation/review";

type ReviewResult = { error?: string };

class ActionError extends Error {}

function zodMessage(error: { issues: Array<{ message: string }> }): string {
  return error.issues[0]?.message ?? "Check the form and try again.";
}

function revalidateReview(courseId: string) {
  revalidatePath("/admin/review");
  revalidatePath(`/admin/review/${courseId}`);
  revalidatePath("/teach/courses");
  revalidatePath(`/teach/courses/${courseId}/builder`);
}

async function applyPendingStructure(courseId: string, tx: Prisma.TransactionClient) {
  const blocked = await tx.lesson.findFirst({
    where: {
      quiz: { attempts: { some: {} } },
      OR: [
        { pendingRemoval: true, module: { courseId } },
        { module: { courseId, pendingRemoval: true } },
      ],
    },
    select: { title: true },
  });
  if (blocked) {
    throw new ActionError(
      `“${blocked.title}” has student attempts, so it cannot be removed. Restore it in the builder.`,
    );
  }

  await tx.question.deleteMany({
    where: { pendingRemoval: true, quiz: { lesson: { module: { courseId } } } },
  });
  await tx.lesson.deleteMany({
    where: { pendingRemoval: true, module: { courseId } },
  });
  await tx.module.deleteMany({
    where: { pendingRemoval: true, courseId },
  });
  await tx.question.updateMany({
    where: { isDraft: true, quiz: { lesson: { module: { courseId } } } },
    data: { isDraft: false },
  });
  await tx.lesson.updateMany({
    where: { isDraft: true, module: { courseId } },
    data: { isDraft: false },
  });
  await tx.module.updateMany({
    where: { isDraft: true, courseId },
    data: { isDraft: false },
  });
}

async function loadCourse(courseId: string) {
  const course = await db.course.findUnique({
    where: { id: courseId },
    select: {
      id: true,
      title: true,
      slug: true,
      status: true,
      publishedAt: true,
      pendingStructuralChanges: true,
      owner: { select: { id: true, name: true, email: true, role: true } },
    },
  });
  if (!course) {
    throw new ActionError("That course was not found.");
  }
  return course;
}

export async function publishCourseAction(input: unknown): Promise<ReviewResult> {
  try {
    const admin = await requireRole(["ADMIN"], "/admin/review");
    const parsed = reviewCourseSchema.safeParse(input);
    if (!parsed.success) {
      return { error: zodMessage(parsed.error) };
    }
    const course = await loadCourse(parsed.data.courseId);
    const status = course.status as CourseStatusName;
    const firstPublish = status === "IN_REVIEW";
    const updatePublish = status === "PUBLISHED" && course.pendingStructuralChanges;
    if (!firstPublish && !updatePublish) {
      return { error: "This course cannot be published from its current status." };
    }
    if (firstPublish && !canTransition(status, "PUBLISHED", admin.role)) {
      return { error: "This course cannot be published from its current status." };
    }

    await db.$transaction(async (tx) => {
      await applyPendingStructure(course.id, tx);
      await tx.course.update({
        where: { id: course.id },
        data: {
          status: "PUBLISHED",
          publishedAt: course.publishedAt ?? new Date(),
          reviewComment: null,
          pendingStructuralChanges: false,
        },
      });
      await logAudit(
        {
          actorId: admin.id,
          action: firstPublish ? "course.published" : "course.update_published",
          objectType: "Course",
          objectId: course.id,
        },
        tx,
      );
    });

    const link = `${env.APP_URL}/teach/courses/${course.id}/builder`;
    await notifyUser({
      userId: course.owner.id,
      message: firstPublish
        ? `Your course “${course.title}” is published.`
        : `Your updates to “${course.title}” are now live.`,
      link: `/teach/courses/${course.id}/builder`,
      email: {
        to: course.owner.email,
        template: "coursePublished",
        data: { name: course.owner.name, courseTitle: course.title, url: link },
      },
    });
    revalidateReview(course.id);
    revalidatePath(`/learn/${course.slug}`);
    return {};
  } catch (error) {
    if (error instanceof ActionError) {
      return { error: error.message };
    }
    throw error;
  }
}

export async function requestChangesAction(input: unknown): Promise<ReviewResult> {
  try {
    const admin = await requireRole(["ADMIN"], "/admin/review");
    const parsed = requestChangesSchema.safeParse(input);
    if (!parsed.success) {
      return { error: zodMessage(parsed.error) };
    }
    const course = await loadCourse(parsed.data.courseId);
    const status = course.status as CourseStatusName;
    const inReview = status === "IN_REVIEW";
    const liveUpdate = status === "PUBLISHED" && course.pendingStructuralChanges;
    if (!inReview && !liveUpdate) {
      return { error: "Changes can be requested while a course is in review." };
    }
    if (inReview && !canTransition(status, "CHANGES_REQUESTED", admin.role)) {
      return { error: "Changes can be requested while a course is in review." };
    }

    await db.$transaction(async (tx) => {
      await tx.course.update({
        where: { id: course.id },
        data: inReview
          ? { status: "CHANGES_REQUESTED", reviewComment: parsed.data.comment }
          : { reviewComment: parsed.data.comment },
      });
      await logAudit(
        {
          actorId: admin.id,
          action: "course.changes_requested",
          objectType: "Course",
          objectId: course.id,
          metadata: { comment: parsed.data.comment },
        },
        tx,
      );
    });

    const link = `${env.APP_URL}/teach/courses/${course.id}/builder`;
    await notifyUser({
      userId: course.owner.id,
      message: `An administrator asked for changes on “${course.title}”.`,
      link: `/teach/courses/${course.id}/builder`,
      email: {
        to: course.owner.email,
        template: "changesRequested",
        data: { name: course.owner.name, courseTitle: course.title, comment: parsed.data.comment, url: link },
      },
    });
    revalidateReview(course.id);
    return {};
  } catch (error) {
    if (error instanceof ActionError) {
      return { error: error.message };
    }
    throw error;
  }
}

export async function unpublishCourseAction(input: unknown): Promise<ReviewResult> {
  try {
    const admin = await requireRole(["ADMIN"], "/admin/review");
    const parsed = reviewCourseSchema.safeParse(input);
    if (!parsed.success) {
      return { error: zodMessage(parsed.error) };
    }
    const course = await loadCourse(parsed.data.courseId);
    const status = course.status as CourseStatusName;
    if (!canTransition(status, "UNPUBLISHED", admin.role)) {
      return { error: "Only a published course can be unpublished." };
    }
    await db.$transaction(async (tx) => {
      await tx.course.update({ where: { id: course.id }, data: { status: "UNPUBLISHED" } });
      await logAudit(
        { actorId: admin.id, action: "course.unpublished", objectType: "Course", objectId: course.id },
        tx,
      );
    });
    revalidateReview(course.id);
    revalidatePath(`/learn/${course.slug}`);
    return {};
  } catch (error) {
    if (error instanceof ActionError) {
      return { error: error.message };
    }
    throw error;
  }
}

export async function republishCourseAction(input: unknown): Promise<ReviewResult> {
  try {
    const admin = await requireRole(["ADMIN"], "/admin/review");
    const parsed = reviewCourseSchema.safeParse(input);
    if (!parsed.success) {
      return { error: zodMessage(parsed.error) };
    }
    const course = await loadCourse(parsed.data.courseId);
    const status = course.status as CourseStatusName;
    if (!canTransition(status, "PUBLISHED", admin.role)) {
      return { error: "Only an unpublished course can be published again this way." };
    }
    await db.$transaction(async (tx) => {
      await tx.course.update({ where: { id: course.id }, data: { status: "PUBLISHED" } });
      await logAudit(
        { actorId: admin.id, action: "course.republished", objectType: "Course", objectId: course.id },
        tx,
      );
    });
    revalidateReview(course.id);
    revalidatePath(`/learn/${course.slug}`);
    return {};
  } catch (error) {
    if (error instanceof ActionError) {
      return { error: error.message };
    }
    throw error;
  }
}

export async function reassignCourseAction(input: unknown): Promise<ReviewResult> {
  try {
    const admin = await requireRole(["ADMIN"], "/admin/review");
    const parsed = reassignCourseSchema.safeParse(input);
    if (!parsed.success) {
      return { error: zodMessage(parsed.error) };
    }
    const course = await loadCourse(parsed.data.courseId);
    const teacher = await db.user.findFirst({
      where: { id: parsed.data.ownerId, role: "TEACHER", status: "ACTIVE" },
      select: { id: true, name: true },
    });
    if (!teacher) {
      return { error: "Choose an active teacher." };
    }
    if (teacher.id === course.owner.id) {
      return { error: "That teacher already owns this course." };
    }
    await db.$transaction(async (tx) => {
      await tx.course.update({ where: { id: course.id }, data: { ownerId: teacher.id } });
      await logAudit(
        {
          actorId: admin.id,
          action: "course.owner_reassigned",
          objectType: "Course",
          objectId: course.id,
          metadata: { from: course.owner.id, to: teacher.id },
        },
        tx,
      );
    });
    await db.notification.create({
      data: {
        userId: teacher.id,
        message: `You are now the owner of “${course.title}”.`,
        link: `/teach/courses/${course.id}/builder`,
      },
    });
    revalidateReview(course.id);
    return {};
  } catch (error) {
    if (error instanceof ActionError) {
      return { error: error.message };
    }
    throw error;
  }
}
