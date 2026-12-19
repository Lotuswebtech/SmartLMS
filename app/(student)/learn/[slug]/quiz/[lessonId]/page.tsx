import { forbidden, notFound } from "next/navigation";
import { QuizTaker } from "@/components/quiz/quiz-taker";
import { requireUser } from "@/lib/auth/guards";
import { enrollmentIsCurrent } from "@/lib/domain/catalog";
import { lessonVisibleToStudents, visibleToStudents } from "@/lib/domain/publishing";
import { attemptsRemaining, bestAttempt, shuffleItems } from "@/lib/domain/quiz";
import { db } from "@/lib/db";
import { storedOptionsSchema } from "@/lib/validation/quiz";

export const instant = false;

export default async function QuizLessonPage({
  params,
}: {
  params: Promise<{ slug: string; lessonId: string }>;
}) {
  const { slug, lessonId } = await params;
  const user = await requireUser(`/learn/${slug}/quiz/${lessonId}`);
  const lesson = await db.lesson.findFirst({
    where: { id: lessonId, type: "QUIZ", module: { course: { slug } } },
    select: {
      id: true,
      title: true,
      isDraft: true,
      pendingRemoval: true,
      module: {
        select: {
          isDraft: true,
          pendingRemoval: true,
          course: { select: { id: true, title: true, ownerId: true, status: true } },
        },
      },
      quiz: {
        select: {
          id: true,
          passMark: true,
          maxAttempts: true,
          shuffleQuestions: true,
          questions: {
            orderBy: { position: "asc" },
            select: { id: true, text: true, options: true, isDraft: true, pendingRemoval: true },
          },
        },
      },
    },
  });
  if (!lesson?.quiz) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="text-3xl font-semibold tracking-tight">Quiz not found</h1>
      </section>
    );
  }

  const course = lesson.module.course;
  const preview = user.role === "ADMIN" || (user.role === "TEACHER" && user.id === course.ownerId);
  if (!preview && user.role !== "STUDENT") {
    forbidden();
  }

  let enrollmentId: string | null = null;
  if (!preview) {
    const enrollment = await db.enrollment.findUnique({
      where: { userId_courseId: { userId: user.id, courseId: course.id } },
      select: { id: true, status: true, leftAt: true },
    });
    const enrolled = enrollment?.status === "ACTIVE" && enrollmentIsCurrent(enrollment);
    if (course.status === "UNPUBLISHED") {
      if (enrolled) {
        return (
          <section className="mx-auto flex max-w-3xl flex-col gap-3 px-4 py-16">
            <h1 className="text-3xl font-semibold tracking-tight">{course.title}</h1>
            <p>This course is no longer available.</p>
          </section>
        );
      }
      notFound();
    }
    if (course.status !== "PUBLISHED" || !lessonVisibleToStudents(lesson, lesson.module)) {
      return (
        <section className="mx-auto max-w-3xl px-4 py-16">
          <h1 className="text-3xl font-semibold tracking-tight">Quiz not found</h1>
        </section>
      );
    }
    if (!enrolled || !enrollment) {
      return (
        <section className="mx-auto flex max-w-3xl flex-col gap-3 px-4 py-16">
          <h1 className="text-3xl font-semibold tracking-tight">{lesson.title}</h1>
          <p>Enroll in this course before taking the quiz.</p>
        </section>
      );
    }
    enrollmentId = enrollment.id;
  }

  const source = preview ? lesson.quiz.questions : lesson.quiz.questions.filter((question) => visibleToStudents(question));
  const questions = (lesson.quiz.shuffleQuestions ? shuffleItems(source) : source).flatMap(
    (question) => {
      const options = storedOptionsSchema.safeParse(question.options);
      if (!options.success) {
        return [];
      }
      return [{ id: question.id, text: question.text, options: options.data }];
    },
  );

  let attemptsRemainingCount: number | null = null;
  let bestScorePercent: number | null = null;
  if (enrollmentId) {
    const [attempts, grants] = await Promise.all([
      db.quizAttempt.findMany({
        where: { enrollmentId, quizId: lesson.quiz.id },
        select: { scorePercent: true },
      }),
      db.extraAttemptGrant.aggregate({
        where: { enrollmentId, quizId: lesson.quiz.id },
        _sum: { extraAttempts: true },
      }),
    ]);
    attemptsRemainingCount = attemptsRemaining(lesson.quiz.maxAttempts, attempts.length, grants._sum.extraAttempts ?? 0);
    bestScorePercent = bestAttempt(attempts)?.scorePercent ?? null;
  }

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-10">
      <p className="text-sm text-muted-foreground">{course.title}</p>
      <h1 className="text-3xl font-semibold tracking-tight">{lesson.title}</h1>
      <QuizTaker
        lessonId={lesson.id}
        questions={questions}
        passMark={lesson.quiz.passMark}
        attemptsRemaining={attemptsRemainingCount}
        bestScorePercent={bestScorePercent}
        recorded={!preview}
      />
    </section>
  );
}
