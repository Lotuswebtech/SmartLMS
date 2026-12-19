import { notFound } from "next/navigation";
import { requireCourseEditor } from "@/lib/auth/course-access";
import type { CourseStatusName } from "@/lib/domain/course-status";
import { db } from "@/lib/db";
import { CourseBuilder } from "@/components/teacher/course-builder";
import type { LessonTypeName, ModuleDraft, QuizOptionDraft, QuizQuestionDraft } from "@/components/teacher/course-types";

export const instant = false;

export default async function CourseBuilderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireCourseEditor(id);
  const [course, categories, enrollments] = await Promise.all([
    db.course.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        slug: true,
        status: true,
        reviewComment: true,
        categoryId: true,
        summary: true,
        description: true,
        learningOutcomes: true,
        coverImageKey: true,
        certificateEnabled: true,
        modules: {
          orderBy: { position: "asc" },
          select: {
            id: true,
            title: true,
            isDraft: true,
            pendingRemoval: true,
            lessons: {
              orderBy: { position: "asc" },
              select: {
                id: true,
                title: true,
                type: true,
                videoUrl: true,
                estimatedMinutes: true,
                bodyHtml: true,
                pdfKey: true,
                pdfDownloadable: true,
                isDraft: true,
                pendingRemoval: true,
                quiz: {
                  select: {
                    id: true,
                    passMark: true,
                    maxAttempts: true,
                    shuffleQuestions: true,
                    requiredForCertificate: true,
                    questions: {
                      orderBy: { position: "asc" },
                      select: {
                        id: true,
                        text: true,
                        options: true,
                        correctOptionId: true,
                        explanation: true,
                        isDraft: true,
                        pendingRemoval: true,
                      },
                    },
                    _count: { select: { questions: true, attempts: true } },
                  },
                },
                _count: { select: { progress: true } },
              },
            },
          },
        },
      },
    }),
    db.category.findMany({ orderBy: { position: "asc" }, select: { id: true, name: true } }),
    db.enrollment.findMany({
      where: { courseId: id, status: "ACTIVE" },
      orderBy: { user: { name: "asc" } },
      select: { id: true, user: { select: { name: true } } },
    }),
  ]);

  if (!course) {
    notFound();
  }

  const modules: ModuleDraft[] = course.modules.map((module) => {
    const lessons = module.lessons.map((lesson) => ({
      id: lesson.id,
      title: lesson.title,
      type: lesson.type as LessonTypeName,
      videoUrl: lesson.videoUrl ?? "",
      estimatedMinutes: lesson.estimatedMinutes,
      bodyHtml: lesson.bodyHtml ?? "",
      pdfKey: lesson.pdfKey ?? "",
      pdfDownloadable: lesson.pdfDownloadable,
      questionCount: lesson.quiz?._count.questions ?? 0,
      progressCount: lesson._count.progress,
      isDraft: lesson.isDraft,
      pendingRemoval: lesson.pendingRemoval,
      quiz: lesson.quiz
        ? {
            id: lesson.quiz.id,
            passMark: lesson.quiz.passMark,
            maxAttempts: lesson.quiz.maxAttempts,
            shuffleQuestions: lesson.quiz.shuffleQuestions,
            requiredForCertificate: lesson.quiz.requiredForCertificate,
            attemptCount: lesson.quiz._count.attempts,
            questions: lesson.quiz.questions.map(
              (question): QuizQuestionDraft => ({
                id: question.id,
                text: question.text,
                options: readOptions(question.options),
                correctOptionId: question.correctOptionId,
                explanation: question.explanation ?? "",
                isDraft: question.isDraft,
                pendingRemoval: question.pendingRemoval,
              }),
            ),
          }
        : null,
    }));
    return {
      id: module.id,
      title: module.title,
      lessons,
      progressCount: lessons.reduce((total, lesson) => total + lesson.progressCount, 0),
      isDraft: module.isDraft,
      pendingRemoval: module.pendingRemoval,
    };
  });

  return (
    <CourseBuilder
      course={{
        id: course.id,
        title: course.title,
        slug: course.slug,
        status: course.status as CourseStatusName,
        reviewComment: course.reviewComment ?? "",
        categoryId: course.categoryId,
        summary: course.summary,
        description: course.description,
        learningOutcomes: course.learningOutcomes,
        coverImageKey: course.coverImageKey ?? "",
        certificateEnabled: course.certificateEnabled,
      }}
      modules={modules}
      categories={categories}
      enrollments={enrollments.map((enrollment) => ({ id: enrollment.id, studentName: enrollment.user.name }))}
    />
  );
}

function readOptions(value: unknown): QuizOptionDraft[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") {
      return [];
    }
    const record = item as { id?: unknown; text?: unknown };
    if (typeof record.id !== "string" || typeof record.text !== "string") {
      return [];
    }
    return [{ id: record.id, text: record.text }];
  });
}
