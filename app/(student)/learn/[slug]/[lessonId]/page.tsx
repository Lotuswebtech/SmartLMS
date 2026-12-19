import { notFound } from "next/navigation";
import { CoursePlayer, type PlayerModule, type PlayerQuiz } from "@/components/learn/course-player";
import { requireUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { enrollmentIsCurrent } from "@/lib/domain/catalog";
import { evaluateCertificate, quizzesBlockingCertificate } from "@/lib/domain/certificate";
import { calculateProgress, isLessonComplete, progressLessons } from "@/lib/domain/progress";
import { lessonVisibleToStudents, visibleToStudents } from "@/lib/domain/publishing";
import { attemptsRemaining, bestAttempt, shuffleItems } from "@/lib/domain/quiz";
import { parseVideoUrl } from "@/lib/domain/video";
import { sanitizeRichText } from "@/lib/sanitize";
import { getSettings } from "@/lib/settings";
import { getSignedUrl } from "@/lib/storage";
import { isStoredFileKey } from "@/lib/storage/paths";
import { storedOptionsSchema } from "@/lib/validation/quiz";

export const instant = false;

export default async function LessonPage({
  params,
}: {
  params: Promise<{ slug: string; lessonId: string }>;
}) {
  const { slug, lessonId } = await params;
  const user = await requireUser(`/learn/${slug}/${lessonId}`);
  const course = await db.course.findUnique({
    where: { slug },
    select: {
      id: true,
      title: true,
      slug: true,
      status: true,
      ownerId: true,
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
              estimatedMinutes: true,
              videoUrl: true,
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
                    select: { id: true, text: true, options: true, isDraft: true, pendingRemoval: true },
                  },
                },
              },
            },
          },
        },
      },
    },
  });
  if (!course) {
    notFound();
  }

  const preview = user.role === "ADMIN" || (user.role === "TEACHER" && user.id === course.ownerId);
  const enrollment = await db.enrollment.findUnique({
    where: { userId_courseId: { userId: user.id, courseId: course.id } },
    select: {
      id: true,
      status: true,
      leftAt: true,
      lessonProgress: { select: { lessonId: true, status: true, lastVideoPositionSeconds: true } },
      quizAttempts: {
        where: { submittedAt: { not: null } },
        select: { passed: true, quiz: { select: { lessonId: true } } },
      },
    },
  });
  const enrolled =
    enrollment != null &&
    enrollmentIsCurrent(enrollment) &&
    (enrollment.status === "ACTIVE" || enrollment.status === "COMPLETED");

  if (!preview && course.status === "UNPUBLISHED") {
    if (enrolled && user.role === "STUDENT") {
      return (
        <section className="mx-auto flex w-full max-w-3xl flex-col gap-3 px-4 py-16">
          <h1 className="text-3xl font-semibold tracking-tight">{course.title}</h1>
          <p>This course is no longer available.</p>
        </section>
      );
    }
    notFound();
  }
  if (!preview && (course.status !== "PUBLISHED" || !enrolled)) {
    notFound();
  }

  const settings = await getSettings();
  const rows = enrollment?.lessonProgress ?? [];
  const attempts = (enrollment?.quizAttempts ?? []).map((attempt) => ({
    lessonId: attempt.quiz.lessonId,
    passed: attempt.passed,
    submitted: true,
  }));
  const visibleLessons = progressLessons(course.modules);
  const rowByLesson = new Map(rows.map((row) => [row.lessonId, row]));
  const completedIds = new Set(
    visibleLessons
      .filter((lesson) => isLessonComplete(lesson, rowByLesson.get(lesson.id), attempts))
      .map((lesson) => lesson.id),
  );
  const progressPercent = preview ? 0 : calculateProgress(visibleLessons, rows, attempts);
  const decision = evaluateCertificate({
    certificateEnabled: course.certificateEnabled,
    progressPercent,
    thresholdPercent: settings.certificateThresholdPercent,
    requiredQuizzes: visibleLessons
      .filter((lesson) => lesson.type === "QUIZ" && lesson.requiredForCertificate)
      .map((lesson) => ({ lessonId: lesson.id, title: lesson.title })),
    attempts,
  });
  const missingQuizzes = preview || enrollment?.status === "COMPLETED" ? [] : quizzesBlockingCertificate(decision);
  const modules: PlayerModule[] = course.modules
    .filter((module) => preview || module.lessons.some((lesson) => lessonVisibleToStudents(lesson, module)))
    .map((module) => ({
      id: module.id,
      title: module.title,
      lessons: module.lessons
        .filter((lesson) => preview || lessonVisibleToStudents(lesson, module))
        .map((lesson) => ({
          id: lesson.id,
          title: lesson.title,
          type: lesson.type,
          estimatedMinutes: lesson.estimatedMinutes,
          completed: completedIds.has(lesson.id),
          requiredForCertificate: lesson.quiz?.requiredForCertificate ?? false,
        })),
    }))
    .filter((module) => module.lessons.length > 0);

  const flat = modules.flatMap((module) => module.lessons);
  const index = flat.findIndex((lesson) => lesson.id === lessonId);
  const current = course.modules.flatMap((module) => module.lessons.map((lesson) => ({ lesson, module }))).find((item) => item.lesson.id === lessonId);
  if (!current || index < 0) {
    notFound();
  }
  if (!preview && !lessonVisibleToStudents(current.lesson, current.module)) {
    notFound();
  }

  const position = enrollment?.lessonProgress.find((row) => row.lessonId === lessonId)?.lastVideoPositionSeconds ?? 0;

  let quiz: PlayerQuiz | null = null;
  if (current.lesson.type === "QUIZ" && current.lesson.quiz) {
    const source = preview
      ? current.lesson.quiz.questions
      : current.lesson.quiz.questions.filter((question) => visibleToStudents(question));
    const questions = (current.lesson.quiz.shuffleQuestions ? shuffleItems(source) : source).flatMap((question) => {
      const options = storedOptionsSchema.safeParse(question.options);
      if (!options.success) {
        return [];
      }
      return [{ id: question.id, text: question.text, options: options.data }];
    });
    let attemptsRemainingCount: number | null = null;
    let bestScorePercent: number | null = null;
    if (enrollment && !preview) {
      const [attempts, grants] = await Promise.all([
        db.quizAttempt.findMany({
          where: { enrollmentId: enrollment.id, quizId: current.lesson.quiz.id },
          select: { scorePercent: true },
        }),
        db.extraAttemptGrant.aggregate({
          where: { enrollmentId: enrollment.id, quizId: current.lesson.quiz.id },
          _sum: { extraAttempts: true },
        }),
      ]);
      attemptsRemainingCount = attemptsRemaining(
        current.lesson.quiz.maxAttempts,
        attempts.length,
        grants._sum.extraAttempts ?? 0,
      );
      bestScorePercent = bestAttempt(attempts)?.scorePercent ?? null;
    }
    quiz = {
      questions,
      passMark: current.lesson.quiz.passMark,
      attemptsRemaining: attemptsRemainingCount,
      bestScorePercent,
      recorded: !preview,
    };
  }

  const pdfUrl =
    current.lesson.pdfKey && isStoredFileKey(current.lesson.pdfKey)
      ? await getSignedUrl(current.lesson.pdfKey)
      : null;

  return (
    <CoursePlayer
      key={lessonId}
      courseTitle={course.title}
      slug={course.slug}
      lessonId={current.lesson.id}
      lessonTitle={current.lesson.title}
      modules={modules}
      progressPercent={progressPercent}
      preview={preview}
      previous={index > 0 ? { id: flat[index - 1].id, title: flat[index - 1].title } : null}
      next={index < flat.length - 1 ? { id: flat[index + 1].id, title: flat[index + 1].title } : null}
      video={current.lesson.videoUrl ? parseVideoUrl(current.lesson.videoUrl) : null}
      startSeconds={position ?? 0}
      readingHtml={current.lesson.type === "READING" ? sanitizeRichText(current.lesson.bodyHtml ?? "") : null}
      pdfUrl={pdfUrl}
      pdfDownloadable={current.lesson.pdfDownloadable}
      quiz={quiz}
      certificateEnabled={!preview && course.certificateEnabled}
      missingQuizzes={missingQuizzes}
    />
  );
}
