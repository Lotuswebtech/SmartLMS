"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma, type LessonType, type VideoProvider } from "@prisma/client";
import { requireUser } from "@/lib/auth/guards";
import { requireCourseEditor } from "@/lib/auth/course-access";
import { logAudit } from "@/lib/audit";
import { db } from "@/lib/db";
import { missingSubmitRequirements } from "@/lib/domain/course-readiness";
import { canEditCourse, canTransition } from "@/lib/domain/course-status";
import { newItemIsDraft, removalWaitsForReview } from "@/lib/domain/publishing";
import { syncPendingStructuralChanges } from "@/lib/publishing/pending";
import { slugify } from "@/lib/domain/slug";
import { parseVideoUrl } from "@/lib/domain/video";
import { sanitizeRichText } from "@/lib/sanitize";
import { isPrivateFileKey, isPublicFileKey } from "@/lib/storage/paths";
import {
  addLessonSchema,
  addModuleSchema,
  courseIdSchema,
  createCourseSchema,
  lessonContentSchema,
  moduleTitleSchema,
  recordIdSchema,
  reorderOutlineSchema,
  updateCourseSchema,
} from "@/lib/validation/course";

export type ActionResult = { error?: string; id?: string; quizId?: string; staged?: boolean };

class ActionError extends Error {}

const lessonTitles: Record<LessonType, string> = {
  VIDEO: "New video",
  READING: "New reading",
  PDF: "New PDF",
  QUIZ: "New quiz",
};

function isRedirectError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    String((error as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")
  );
}

function zodMessage(error: { issues: Array<{ message: string }> }): string {
  return error.issues[0]?.message ?? "Check the form and try again.";
}

async function editableCourse(courseId: string) {
  const access = await requireCourseEditor(courseId);
  if (!canEditCourse(access.course.status)) {
    throw new ActionError("This course is in review. You can edit it again after the admin responds.");
  }
  return access;
}

async function uniqueSlug(title: string): Promise<string> {
  const base = slugify(title, "course");
  let slug = base;
  let suffix = 2;
  while (await db.course.findUnique({ where: { slug }, select: { id: true } })) {
    slug = `${base.slice(0, 70)}-${suffix}`;
    suffix += 1;
  }
  return slug;
}

function assertCover(key: string) {
  if (key && (!isPublicFileKey(key) || !key.startsWith("covers/"))) {
    throw new ActionError("Choose a cover image.");
  }
}

function revalidateCourse(courseId: string) {
  revalidatePath("/teach/courses");
  revalidatePath(`/teach/courses/${courseId}/builder`);
  revalidatePath("/admin/review");
  revalidatePath(`/admin/review/${courseId}`);
}

function removalBlocked(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && (error.code === "P2003" || error.code === "P2014");
}

export async function createCourseAction(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireUser("/teach/courses/new");
    if (user.role !== "TEACHER" && user.role !== "ADMIN") {
      return { error: "You cannot create a course." };
    }
    const parsed = createCourseSchema.safeParse(input);
    if (!parsed.success) {
      return { error: zodMessage(parsed.error) };
    }
    assertCover(parsed.data.coverImageKey);
    const category = await db.category.findUnique({
      where: { id: parsed.data.categoryId },
      select: { id: true },
    });
    if (!category) {
      return { error: "Choose a category." };
    }

    const course = await db.course.create({
      data: {
        ownerId: user.id,
        categoryId: category.id,
        title: parsed.data.title,
        slug: await uniqueSlug(parsed.data.title),
        summary: parsed.data.summary,
        description: sanitizeRichText(parsed.data.description),
        learningOutcomes: parsed.data.learningOutcomes,
        coverImageKey: parsed.data.coverImageKey || null,
        certificateEnabled: parsed.data.certificateEnabled,
        priceCents: 0,
        status: "DRAFT",
      },
      select: { id: true },
    });
    revalidatePath("/teach/courses");
    redirect(`/teach/courses/${course.id}/builder`);
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }
    if (error instanceof ActionError) {
      return { error: error.message };
    }
    throw error;
  }
}

export async function updateCourseAction(input: unknown): Promise<ActionResult> {
  try {
    const parsed = updateCourseSchema.safeParse(input);
    if (!parsed.success) {
      return { error: zodMessage(parsed.error) };
    }
    await editableCourse(parsed.data.id);
    assertCover(parsed.data.coverImageKey);
    const category = await db.category.findUnique({
      where: { id: parsed.data.categoryId },
      select: { id: true },
    });
    if (!category) {
      return { error: "Choose a category." };
    }

    await db.course.update({
      where: { id: parsed.data.id },
      data: {
        title: parsed.data.title,
        categoryId: category.id,
        summary: parsed.data.summary,
        description: sanitizeRichText(parsed.data.description),
        learningOutcomes: parsed.data.learningOutcomes,
        coverImageKey: parsed.data.coverImageKey || null,
        certificateEnabled: parsed.data.certificateEnabled,
      },
    });
    revalidateCourse(parsed.data.id);
    return {};
  } catch (error) {
    if (error instanceof ActionError) {
      return { error: error.message };
    }
    throw error;
  }
}

export async function addModuleAction(input: unknown): Promise<ActionResult> {
  try {
    const parsed = addModuleSchema.safeParse(input);
    if (!parsed.success) {
      return { error: zodMessage(parsed.error) };
    }
    const { course } = await editableCourse(parsed.data.courseId);
    const last = await db.module.aggregate({
      where: { courseId: parsed.data.courseId },
      _max: { position: true },
    });
    const isDraft = newItemIsDraft(course.status);
    const courseModule = await db.module.create({
      data: {
        courseId: parsed.data.courseId,
        title: "New module",
        position: (last._max.position ?? -1) + 1,
        isDraft,
      },
      select: { id: true },
    });
    if (isDraft) {
      await syncPendingStructuralChanges(course.id);
    }
    revalidateCourse(parsed.data.courseId);
    return { id: courseModule.id, staged: isDraft };
  } catch (error) {
    if (error instanceof ActionError) {
      return { error: error.message };
    }
    throw error;
  }
}

export async function renameModuleAction(input: unknown): Promise<ActionResult> {
  try {
    const parsed = moduleTitleSchema.safeParse(input);
    if (!parsed.success) {
      return { error: zodMessage(parsed.error) };
    }
    const courseModule = await db.module.findUnique({
      where: { id: parsed.data.id },
      select: { id: true, courseId: true },
    });
    if (!courseModule) {
      return { error: "That module was not found." };
    }
    await editableCourse(courseModule.courseId);
    await db.module.update({ where: { id: courseModule.id }, data: { title: parsed.data.title } });
    revalidateCourse(courseModule.courseId);
    return {};
  } catch (error) {
    if (error instanceof ActionError) {
      return { error: error.message };
    }
    throw error;
  }
}

export async function deleteModuleAction(input: unknown): Promise<ActionResult> {
  try {
    const parsed = recordIdSchema.safeParse(input);
    if (!parsed.success) {
      return { error: zodMessage(parsed.error) };
    }
    const courseModule = await db.module.findUnique({
      where: { id: parsed.data.id },
      select: { id: true, courseId: true, isDraft: true, pendingRemoval: true },
    });
    if (!courseModule) {
      return { error: "That module was not found." };
    }
    const { course } = await editableCourse(courseModule.courseId);
    if (removalWaitsForReview(course.status, courseModule)) {
      await db.module.update({ where: { id: courseModule.id }, data: { pendingRemoval: true } });
      await syncPendingStructuralChanges(course.id);
      revalidateCourse(course.id);
      return { staged: true };
    }
    try {
      await db.module.delete({ where: { id: courseModule.id } });
    } catch (error) {
      if (removalBlocked(error)) {
        return { error: "Students have already taken a quiz in this module, so it cannot be deleted." };
      }
      throw error;
    }
    await syncPendingStructuralChanges(course.id);
    revalidateCourse(course.id);
    return {};
  } catch (error) {
    if (error instanceof ActionError) {
      return { error: error.message };
    }
    throw error;
  }
}

export async function addLessonAction(input: unknown): Promise<ActionResult> {
  try {
    const parsed = addLessonSchema.safeParse(input);
    if (!parsed.success) {
      return { error: zodMessage(parsed.error) };
    }
    const courseModule = await db.module.findUnique({
      where: { id: parsed.data.moduleId },
      select: { id: true, courseId: true },
    });
    if (!courseModule) {
      return { error: "That module was not found." };
    }
    const { course } = await editableCourse(courseModule.courseId);
    const last = await db.lesson.aggregate({
      where: { moduleId: courseModule.id },
      _max: { position: true },
    });
    const isDraft = newItemIsDraft(course.status);
    const lesson = await db.lesson.create({
      data: {
        moduleId: courseModule.id,
        title: lessonTitles[parsed.data.type],
        type: parsed.data.type,
        position: (last._max.position ?? -1) + 1,
        isDraft,
        quiz: parsed.data.type === "QUIZ" ? { create: {} } : undefined,
      },
      select: { id: true, quiz: { select: { id: true } } },
    });
    if (isDraft) {
      await syncPendingStructuralChanges(course.id);
    }
    revalidateCourse(course.id);
    return { id: lesson.id, quizId: lesson.quiz?.id, staged: isDraft };
  } catch (error) {
    if (error instanceof ActionError) {
      return { error: error.message };
    }
    throw error;
  }
}

export async function updateLessonAction(input: unknown): Promise<ActionResult> {
  try {
    const parsed = lessonContentSchema.safeParse(input);
    if (!parsed.success) {
      return { error: zodMessage(parsed.error) };
    }
    const lesson = await db.lesson.findUnique({
      where: { id: parsed.data.id },
      select: { id: true, type: true, module: { select: { courseId: true } } },
    });
    if (!lesson) {
      return { error: "That lesson was not found." };
    }
    await editableCourse(lesson.module.courseId);

    const data: Prisma.LessonUpdateInput = {
      title: parsed.data.title,
      estimatedMinutes: parsed.data.estimatedMinutes,
    };

    if (lesson.type === "VIDEO") {
      const raw = parsed.data.videoUrl.trim();
      if (!raw) {
        data.videoUrl = null;
        data.videoProvider = null;
      } else {
        const video = parseVideoUrl(raw);
        if (!video) {
          return { error: "We couldn't load this video" };
        }
        data.videoUrl = raw;
        data.videoProvider = video.provider as VideoProvider;
      }
    }

    if (lesson.type === "READING") {
      data.bodyHtml = sanitizeRichText(parsed.data.bodyHtml);
    }

    if (lesson.type === "PDF") {
      if (parsed.data.pdfKey && !isPrivateFileKey(parsed.data.pdfKey)) {
        return { error: "Use a PDF." };
      }
      data.pdfKey = parsed.data.pdfKey || null;
      data.pdfDownloadable = parsed.data.pdfDownloadable;
    }

    await db.lesson.update({ where: { id: lesson.id }, data });
    revalidateCourse(lesson.module.courseId);
    return {};
  } catch (error) {
    if (error instanceof ActionError) {
      return { error: error.message };
    }
    throw error;
  }
}

export async function deleteLessonAction(input: unknown): Promise<ActionResult> {
  try {
    const parsed = recordIdSchema.safeParse(input);
    if (!parsed.success) {
      return { error: zodMessage(parsed.error) };
    }
    const lesson = await db.lesson.findUnique({
      where: { id: parsed.data.id },
      select: { id: true, isDraft: true, pendingRemoval: true, module: { select: { courseId: true } } },
    });
    if (!lesson) {
      return { error: "That lesson was not found." };
    }
    const { course } = await editableCourse(lesson.module.courseId);
    if (removalWaitsForReview(course.status, lesson)) {
      await db.lesson.update({ where: { id: lesson.id }, data: { pendingRemoval: true } });
      await syncPendingStructuralChanges(course.id);
      revalidateCourse(course.id);
      return { staged: true };
    }
    try {
      await db.lesson.delete({ where: { id: lesson.id } });
    } catch (error) {
      if (removalBlocked(error)) {
        return { error: "Students have already taken this quiz, so it cannot be deleted." };
      }
      throw error;
    }
    await syncPendingStructuralChanges(course.id);
    revalidateCourse(course.id);
    return {};
  } catch (error) {
    if (error instanceof ActionError) {
      return { error: error.message };
    }
    throw error;
  }
}

export async function reorderOutlineAction(input: unknown): Promise<ActionResult> {
  try {
    const parsed = reorderOutlineSchema.safeParse(input);
    if (!parsed.success) {
      return { error: zodMessage(parsed.error) };
    }
    await editableCourse(parsed.data.courseId);
    const existing = await db.module.findMany({
      where: { courseId: parsed.data.courseId },
      select: { id: true, lessons: { select: { id: true } } },
    });
    const moduleIds = new Set(existing.map((module) => module.id));
    const lessonIds = new Set(existing.flatMap((module) => module.lessons.map((lesson) => lesson.id)));
    const incomingModules = parsed.data.modules.map((module) => module.id);
    const incomingLessons = parsed.data.modules.flatMap((module) => module.lessonIds);
    const sameModules =
      incomingModules.length === moduleIds.size &&
      new Set(incomingModules).size === incomingModules.length &&
      incomingModules.every((id) => moduleIds.has(id));
    const sameLessons =
      incomingLessons.length === lessonIds.size &&
      new Set(incomingLessons).size === incomingLessons.length &&
      incomingLessons.every((id) => lessonIds.has(id));
    if (!sameModules || !sameLessons) {
      return { error: "The outline is out of date. Refresh the page." };
    }

    await db.$transaction(async (tx) => {
      for (const [moduleIndex, outlineModule] of parsed.data.modules.entries()) {
        await tx.module.update({ where: { id: outlineModule.id }, data: { position: moduleIndex } });
        for (const [lessonIndex, lessonId] of outlineModule.lessonIds.entries()) {
          await tx.lesson.update({
            where: { id: lessonId },
            data: { position: lessonIndex, moduleId: outlineModule.id },
          });
        }
      }
    });
    revalidateCourse(parsed.data.courseId);
    return {};
  } catch (error) {
    if (error instanceof ActionError) {
      return { error: error.message };
    }
    throw error;
  }
}

export async function restoreModuleAction(input: unknown): Promise<ActionResult> {
  try {
    const parsed = recordIdSchema.safeParse(input);
    if (!parsed.success) {
      return { error: zodMessage(parsed.error) };
    }
    const courseModule = await db.module.findUnique({
      where: { id: parsed.data.id },
      select: { id: true, courseId: true },
    });
    if (!courseModule) {
      return { error: "That module was not found." };
    }
    const { course } = await editableCourse(courseModule.courseId);
    await db.module.update({ where: { id: courseModule.id }, data: { pendingRemoval: false } });
    await syncPendingStructuralChanges(course.id);
    revalidateCourse(course.id);
    return {};
  } catch (error) {
    if (error instanceof ActionError) {
      return { error: error.message };
    }
    throw error;
  }
}

export async function restoreLessonAction(input: unknown): Promise<ActionResult> {
  try {
    const parsed = recordIdSchema.safeParse(input);
    if (!parsed.success) {
      return { error: zodMessage(parsed.error) };
    }
    const lesson = await db.lesson.findUnique({
      where: { id: parsed.data.id },
      select: { id: true, module: { select: { courseId: true } } },
    });
    if (!lesson) {
      return { error: "That lesson was not found." };
    }
    const { course } = await editableCourse(lesson.module.courseId);
    await db.lesson.update({ where: { id: lesson.id }, data: { pendingRemoval: false } });
    await syncPendingStructuralChanges(course.id);
    revalidateCourse(course.id);
    return {};
  } catch (error) {
    if (error instanceof ActionError) {
      return { error: error.message };
    }
    throw error;
  }
}

export async function submitCourseAction(input: unknown): Promise<ActionResult & { missing?: string[] }> {
  try {
    const parsed = courseIdSchema.safeParse(input);
    if (!parsed.success) {
      return { error: zodMessage(parsed.error) };
    }
    const { user, course } = await requireCourseEditor(parsed.data.courseId);
    if (!canEditCourse(course.status) || !canTransition(course.status, "IN_REVIEW", user.role)) {
      return { error: "This course cannot be submitted from its current status." };
    }

    const full = await db.course.findUnique({
      where: { id: course.id },
      select: {
        summary: true,
        coverImageKey: true,
        modules: {
          orderBy: { position: "asc" },
          select: {
            title: true,
            lessons: {
              orderBy: { position: "asc" },
              select: {
                title: true,
                type: true,
                quiz: { select: { _count: { select: { questions: true } } } },
              },
            },
          },
        },
      },
    });
    if (!full) {
      return { error: "That course was not found." };
    }

    const missing = missingSubmitRequirements({
      summary: full.summary,
      coverImageKey: full.coverImageKey,
      modules: full.modules.map((module) => ({
        title: module.title,
        lessons: module.lessons.map((lesson) => ({
          title: lesson.title,
          type: lesson.type,
          questionCount: lesson.quiz?._count.questions ?? 0,
        })),
      })),
    });
    if (missing.length > 0) {
      return { missing };
    }

    await db.$transaction(async (tx) => {
      await tx.course.update({
        where: { id: course.id },
        data: { status: "IN_REVIEW", submittedAt: new Date(), reviewComment: null },
      });
      await logAudit(
        {
          actorId: user.id,
          action: "course.submitted",
          objectType: "Course",
          objectId: course.id,
        },
        tx,
      );
    });
    revalidateCourse(course.id);
    return {};
  } catch (error) {
    if (error instanceof ActionError) {
      return { error: error.message };
    }
    throw error;
  }
}
