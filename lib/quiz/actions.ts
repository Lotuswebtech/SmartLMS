"use server";

import { revalidatePath } from "next/cache";
import { nanoid } from "nanoid";
import { Prisma } from "@prisma/client";
import { requireCourseEditor } from "@/lib/auth/course-access";
import { requireUser } from "@/lib/auth/guards";
import { logAudit } from "@/lib/audit";
import { db } from "@/lib/db";
import { enrollmentIsCurrent } from "@/lib/domain/catalog";
import { canEditCourse } from "@/lib/domain/course-status";
import { lessonVisibleToStudents, newItemIsDraft, removalWaitsForReview, visibleToStudents } from "@/lib/domain/publishing";
import { syncPendingStructuralChanges } from "@/lib/publishing/pending";
import {
  QUIZ_ATTEMPT_EDIT_WARNING,
  attemptsRemaining,
  bestAttempt,
  canRevealCorrectAnswers,
  gradeQuiz,
  isPassed,
  type QuizAnswerMap,
} from "@/lib/domain/quiz";
import { onLessonActivity, type LessonActivityResult } from "@/lib/services/onLessonActivity";
import {
  addQuizQuestionSchema,
  deleteQuizQuestionSchema,
  grantExtraAttemptsSchema,
  reorderQuizQuestionsSchema,
  saveQuizQuestionSchema,
  storedOptionsSchema,
  submitQuizAttemptSchema,
  updateQuizSettingsSchema,
} from "@/lib/validation/quiz";

export type QuizOptionResult = { id: string; text: string };

export type QuizQuestionResult = {
  id: string;
  text: string;
  options: QuizOptionResult[];
  selectedOptionId: string | null;
  correct: boolean;
  explanation: string | null;
  correctOptionId: string | null;
};

export type QuizTakeResult = {
  scorePercent: number;
  passed: boolean;
  passMark: number;
  attemptsRemaining: number | null;
  bestScorePercent: number;
  recorded: boolean;
  questions: QuizQuestionResult[];
  activity?: LessonActivityResult;
};

export type QuizActionResult = {
  error?: string;
  id?: string;
  question?: {
    id: string;
    text: string;
    options: QuizOptionResult[];
    correctOptionId: string;
    explanation: string;
    isDraft: boolean;
    pendingRemoval: boolean;
  };
  result?: QuizTakeResult;
  staged?: boolean;
};

class ActionError extends Error {}

function zodMessage(error: { issues: Array<{ message: string }> }): string {
  return error.issues[0]?.message ?? "Check the form and try again.";
}

function readOptions(value: unknown): QuizOptionResult[] {
  const parsed = storedOptionsSchema.safeParse(value);
  return parsed.success ? parsed.data : [];
}

function readAnswers(value: unknown): QuizAnswerMap {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }
  const answers: QuizAnswerMap = {};
  for (const [questionId, optionId] of Object.entries(value)) {
    if (typeof optionId === "string") {
      answers[questionId] = optionId;
    }
  }
  return answers;
}

async function editableQuiz(quizId: string) {
  const quiz = await db.quiz.findUnique({
    where: { id: quizId },
    select: {
      id: true,
      lesson: {
        select: {
          id: true,
          module: { select: { course: { select: { id: true, slug: true, status: true, ownerId: true } } } },
        },
      },
    },
  });
  if (!quiz) {
    throw new ActionError("That quiz was not found.");
  }
  const course = quiz.lesson.module.course;
  const access = await requireCourseEditor(course.id);
  if (!canEditCourse(course.status)) {
    throw new ActionError("This course is in review. You can edit it again after the admin responds.");
  }
  return { quiz, course, user: access.user };
}

async function assertQuestionEdit(quizId: string, confirmed: boolean) {
  const attemptCount = await db.quizAttempt.count({ where: { quizId } });
  if (attemptCount > 0 && !confirmed) {
    throw new ActionError(QUIZ_ATTEMPT_EDIT_WARNING);
  }
}

function revalidateQuiz(courseId: string, slug: string, lessonId: string) {
  revalidatePath(`/teach/courses/${courseId}/builder`);
  revalidatePath(`/learn/${slug}/quiz/${lessonId}`);
  revalidatePath("/admin/review");
  revalidatePath(`/admin/review/${courseId}`);
}

export async function updateQuizSettingsAction(input: unknown): Promise<QuizActionResult> {
  try {
    const parsed = updateQuizSettingsSchema.safeParse(input);
    if (!parsed.success) {
      return { error: zodMessage(parsed.error) };
    }
    const { course, quiz } = await editableQuiz(parsed.data.quizId);
    await db.quiz.update({
      where: { id: quiz.id },
      data: {
        passMark: parsed.data.passMark,
        maxAttempts: parsed.data.maxAttempts,
        shuffleQuestions: parsed.data.shuffleQuestions,
        requiredForCertificate: parsed.data.requiredForCertificate,
      },
    });
    revalidateQuiz(course.id, course.slug, quiz.lesson.id);
    return {};
  } catch (error) {
    if (error instanceof ActionError) {
      return { error: error.message };
    }
    throw error;
  }
}

export async function addQuizQuestionAction(input: unknown): Promise<QuizActionResult> {
  try {
    const parsed = addQuizQuestionSchema.safeParse(input);
    if (!parsed.success) {
      return { error: zodMessage(parsed.error) };
    }
    const { course, quiz } = await editableQuiz(parsed.data.quizId);
    await assertQuestionEdit(quiz.id, parsed.data.confirmed);
    const last = await db.question.aggregate({ where: { quizId: quiz.id }, _max: { position: true } });
    const firstOption = nanoid();
    const secondOption = nanoid();
    const options = [
      { id: firstOption, text: "Option 1" },
      { id: secondOption, text: "Option 2" },
    ];
    const isDraft = newItemIsDraft(course.status);
    const question = await db.question.create({
      data: {
        quizId: quiz.id,
        text: "New question",
        options,
        correctOptionId: firstOption,
        position: (last._max.position ?? -1) + 1,
        isDraft,
      },
      select: { id: true, text: true, explanation: true },
    });
    if (isDraft) {
      await syncPendingStructuralChanges(course.id);
    }
    revalidateQuiz(course.id, course.slug, quiz.lesson.id);
    return {
      id: question.id,
      question: {
        id: question.id,
        text: question.text,
        options,
        correctOptionId: firstOption,
        explanation: question.explanation ?? "",
        isDraft,
        pendingRemoval: false,
      },
    };
  } catch (error) {
    if (error instanceof ActionError) {
      return { error: error.message };
    }
    throw error;
  }
}

export async function saveQuizQuestionAction(input: unknown): Promise<QuizActionResult> {
  try {
    const parsed = saveQuizQuestionSchema.safeParse(input);
    if (!parsed.success) {
      return { error: zodMessage(parsed.error) };
    }
    const question = await db.question.findUnique({
      where: { id: parsed.data.id },
      select: { id: true, quizId: true },
    });
    if (!question) {
      return { error: "That question was not found." };
    }
    const { course, quiz } = await editableQuiz(question.quizId);
    await assertQuestionEdit(quiz.id, parsed.data.confirmed);
    await db.question.update({
      where: { id: question.id },
      data: {
        text: parsed.data.text,
        options: parsed.data.options,
        correctOptionId: parsed.data.correctOptionId,
        explanation: parsed.data.explanation || null,
      },
    });
    revalidateQuiz(course.id, course.slug, quiz.lesson.id);
    return {};
  } catch (error) {
    if (error instanceof ActionError) {
      return { error: error.message };
    }
    throw error;
  }
}

export async function deleteQuizQuestionAction(input: unknown): Promise<QuizActionResult> {
  try {
    const parsed = deleteQuizQuestionSchema.safeParse(input);
    if (!parsed.success) {
      return { error: zodMessage(parsed.error) };
    }
    const question = await db.question.findUnique({
      where: { id: parsed.data.id },
      select: { id: true, quizId: true, isDraft: true, pendingRemoval: true },
    });
    if (!question) {
      return { error: "That question was not found." };
    }
    const { course, quiz } = await editableQuiz(question.quizId);
    await assertQuestionEdit(quiz.id, parsed.data.confirmed);
    if (removalWaitsForReview(course.status, question)) {
      await db.question.update({ where: { id: question.id }, data: { pendingRemoval: true } });
      await syncPendingStructuralChanges(course.id);
      revalidateQuiz(course.id, course.slug, quiz.lesson.id);
      return { staged: true };
    }
    await db.question.delete({ where: { id: question.id } });
    await syncPendingStructuralChanges(course.id);
    revalidateQuiz(course.id, course.slug, quiz.lesson.id);
    return {};
  } catch (error) {
    if (error instanceof ActionError) {
      return { error: error.message };
    }
    throw error;
  }
}

export async function reorderQuizQuestionsAction(input: unknown): Promise<QuizActionResult> {
  try {
    const parsed = reorderQuizQuestionsSchema.safeParse(input);
    if (!parsed.success) {
      return { error: zodMessage(parsed.error) };
    }
    const { course, quiz } = await editableQuiz(parsed.data.quizId);
    await assertQuestionEdit(quiz.id, parsed.data.confirmed);
    const existing = await db.question.findMany({ where: { quizId: quiz.id }, select: { id: true } });
    const existingIds = new Set(existing.map((question) => question.id));
    const same =
      parsed.data.ids.length === existingIds.size &&
      new Set(parsed.data.ids).size === parsed.data.ids.length &&
      parsed.data.ids.every((id) => existingIds.has(id));
    if (!same) {
      return { error: "The question list is out of date. Refresh the page." };
    }
    await db.$transaction(async (tx) => {
      for (const [position, id] of parsed.data.ids.entries()) {
        await tx.question.update({ where: { id }, data: { position } });
      }
    });
    revalidateQuiz(course.id, course.slug, quiz.lesson.id);
    return {};
  } catch (error) {
    if (error instanceof ActionError) {
      return { error: error.message };
    }
    throw error;
  }
}

type StoredQuestion = {
  id: string;
  text: string;
  options: Prisma.JsonValue;
  correctOptionId: string;
  explanation: string | null;
};

function presentQuestion(
  question: StoredQuestion,
  answers: QuizAnswerMap,
  reveal: boolean,
): QuizQuestionResult {
  const options = readOptions(question.options);
  const selectedOptionId = answers[question.id] ?? null;
  return {
    id: question.id,
    text: question.text,
    options,
    selectedOptionId,
    correct: selectedOptionId === question.correctOptionId,
    explanation: question.explanation,
    correctOptionId: reveal ? question.correctOptionId : null,
  };
}

export async function submitQuizAttemptAction(input: unknown): Promise<QuizActionResult> {
  try {
    const parsed = submitQuizAttemptSchema.safeParse(input);
    if (!parsed.success) {
      return { error: zodMessage(parsed.error) };
    }
    const user = await requireUser(`/learn`);
    const lesson = await db.lesson.findUnique({
      where: { id: parsed.data.lessonId },
      select: {
        id: true,
        type: true,
        isDraft: true,
        pendingRemoval: true,
        module: {
          select: {
            isDraft: true,
            pendingRemoval: true,
            course: { select: { id: true, ownerId: true, slug: true, status: true } },
          },
        },
        quiz: {
          select: {
            id: true,
            passMark: true,
            maxAttempts: true,
            questions: { orderBy: { position: "asc" } },
          },
        },
      },
    });
    if (!lesson || lesson.type !== "QUIZ" || !lesson.quiz) {
      return { error: "That quiz was not found." };
    }
    const course = lesson.module.course;
    const preview = user.role === "ADMIN" || (user.role === "TEACHER" && user.id === course.ownerId);
    if (!preview && user.role !== "STUDENT") {
      return { error: "You cannot take this quiz." };
    }
    if (!preview && course.status === "UNPUBLISHED") {
      return { error: "This course is no longer available." };
    }
    if (!preview && (course.status !== "PUBLISHED" || !lessonVisibleToStudents(lesson, lesson.module))) {
      return { error: "That quiz was not found." };
    }

    const quiz = lesson.quiz;
    const questions = preview ? quiz.questions : quiz.questions.filter((question) => visibleToStudents(question));
    if (questions.length === 0) {
      return { error: "This quiz has no questions yet." };
    }
    const missing = questions.some((question) => !parsed.data.answers[question.id]);
    if (missing) {
      return { error: "Answer every question before submitting." };
    }

    const grade = gradeQuiz(questions, parsed.data.answers);
    const passed = isPassed(grade.scorePercent, quiz.passMark);

    if (preview) {
      return {
        result: {
          scorePercent: grade.scorePercent,
          passed,
          passMark: quiz.passMark,
          attemptsRemaining: null,
          bestScorePercent: grade.scorePercent,
          recorded: false,
          questions: questions.map((question) =>
            presentQuestion(question, parsed.data.answers, canRevealCorrectAnswers({ passed, attemptsRemaining: null })),
          ),
        },
      };
    }

    const enrollment = await db.enrollment.findUnique({
      where: { userId_courseId: { userId: user.id, courseId: course.id } },
      select: { id: true, status: true, leftAt: true },
    });
    if (
      !enrollment ||
      !enrollmentIsCurrent(enrollment) ||
      (enrollment.status !== "ACTIVE" && enrollment.status !== "COMPLETED")
    ) {
      return { error: "Enroll in this course before taking the quiz." };
    }

    const existing = await db.quizAttempt.findUnique({
      where: { clientAttemptId: parsed.data.clientAttemptId },
      select: { id: true, enrollmentId: true, quizId: true, answers: true, scorePercent: true, passed: true },
    });
    if (existing) {
      if (existing.enrollmentId !== enrollment.id || existing.quizId !== quiz.id) {
        return { error: "This attempt was already submitted." };
      }
      return {
        result: await finishAttempt(
          { ...quiz, questions },
          enrollment.id,
          existing.scorePercent,
          existing.passed,
          readAnswers(existing.answers),
        ),
      };
    }

    const used = await db.quizAttempt.count({ where: { enrollmentId: enrollment.id, quizId: quiz.id } });
    const grants = await db.extraAttemptGrant.aggregate({
      where: { enrollmentId: enrollment.id, quizId: quiz.id },
      _sum: { extraAttempts: true },
    });
    const remaining = attemptsRemaining(quiz.maxAttempts, used, grants._sum.extraAttempts ?? 0);
    if (remaining === 0) {
      return { error: "You've used all attempts. Contact your teacher." };
    }

    try {
      await db.quizAttempt.create({
        data: {
          clientAttemptId: parsed.data.clientAttemptId,
          enrollmentId: enrollment.id,
          quizId: quiz.id,
          answers: parsed.data.answers,
          scorePercent: grade.scorePercent,
          passed,
          submittedAt: new Date(),
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        const raced = await db.quizAttempt.findUnique({
          where: { clientAttemptId: parsed.data.clientAttemptId },
          select: { enrollmentId: true, quizId: true, answers: true, scorePercent: true, passed: true },
        });
        if (raced && raced.enrollmentId === enrollment.id && raced.quizId === quiz.id) {
          return {
            result: await finishAttempt(
              { ...quiz, questions },
              enrollment.id,
              raced.scorePercent,
              raced.passed,
              readAnswers(raced.answers),
            ),
          };
        }
      }
      throw error;
    }

    return {
      result: await finishAttempt({ ...quiz, questions }, enrollment.id, grade.scorePercent, passed, parsed.data.answers),
    };
  } catch (error) {
    if (error instanceof ActionError) {
      return { error: error.message };
    }
    throw error;
  }
}

async function finishAttempt(
  quiz: {
    id: string;
    passMark: number;
    maxAttempts: number | null;
    questions: StoredQuestion[];
  },
  enrollmentId: string,
  scorePercent: number,
  passed: boolean,
  answers: QuizAnswerMap,
): Promise<QuizTakeResult> {
  const result = await attemptResult(quiz, enrollmentId, scorePercent, passed, answers);
  const activity = await onLessonActivity(enrollmentId);
  revalidatePath("/dashboard");
  revalidatePath("/certificates");
  return { ...result, activity };
}

async function attemptResult(
  quiz: {
    id: string;
    passMark: number;
    maxAttempts: number | null;
    questions: StoredQuestion[];
  },
  enrollmentId: string,
  scorePercent: number,
  passed: boolean,
  answers: QuizAnswerMap,
): Promise<QuizTakeResult> {
  const attempts = await db.quizAttempt.findMany({
    where: { enrollmentId, quizId: quiz.id },
    select: { scorePercent: true, passed: true },
  });
  const grants = await db.extraAttemptGrant.aggregate({
    where: { enrollmentId, quizId: quiz.id },
    _sum: { extraAttempts: true },
  });
  const remaining = attemptsRemaining(quiz.maxAttempts, attempts.length, grants._sum.extraAttempts ?? 0);
  const best = bestAttempt(attempts);
  const everPassed = attempts.some((attempt) => attempt.passed) || passed;
  const reveal = canRevealCorrectAnswers({ passed: everPassed, attemptsRemaining: remaining });
  return {
    scorePercent,
    passed,
    passMark: quiz.passMark,
    attemptsRemaining: remaining,
    bestScorePercent: best?.scorePercent ?? scorePercent,
    recorded: true,
    questions: quiz.questions.map((question) => presentQuestion(question, answers, reveal)),
  };
}

export async function restoreQuizQuestionAction(input: unknown): Promise<QuizActionResult> {
  try {
    const parsed = deleteQuizQuestionSchema.safeParse(input);
    if (!parsed.success) {
      return { error: zodMessage(parsed.error) };
    }
    const question = await db.question.findUnique({
      where: { id: parsed.data.id },
      select: { id: true, quizId: true },
    });
    if (!question) {
      return { error: "That question was not found." };
    }
    const { course, quiz } = await editableQuiz(question.quizId);
    await db.question.update({ where: { id: question.id }, data: { pendingRemoval: false } });
    await syncPendingStructuralChanges(course.id);
    revalidateQuiz(course.id, course.slug, quiz.lesson.id);
    return {};
  } catch (error) {
    if (error instanceof ActionError) {
      return { error: error.message };
    }
    throw error;
  }
}

export async function grantExtraAttemptsAction(input: unknown): Promise<QuizActionResult> {
  try {
    const parsed = grantExtraAttemptsSchema.safeParse(input);
    if (!parsed.success) {
      return { error: zodMessage(parsed.error) };
    }
    const user = await requireUser("/teach/courses");
    if (user.role !== "ADMIN" && user.role !== "TEACHER") {
      return { error: "You cannot grant extra attempts." };
    }
    const [enrollment, quiz] = await Promise.all([
      db.enrollment.findUnique({
        where: { id: parsed.data.enrollmentId },
        select: { id: true, courseId: true, course: { select: { ownerId: true } } },
      }),
      db.quiz.findUnique({
        where: { id: parsed.data.quizId },
        select: { id: true, lesson: { select: { module: { select: { courseId: true } } } } },
      }),
    ]);
    if (!enrollment || !quiz) {
      return { error: "That enrollment or quiz was not found." };
    }
    if (quiz.lesson.module.courseId !== enrollment.courseId) {
      return { error: "That quiz is not part of this enrollment." };
    }
    if (user.role === "TEACHER" && enrollment.course.ownerId !== user.id) {
      return { error: "You can grant attempts only for your own courses." };
    }
    await db.extraAttemptGrant.create({
      data: {
        enrollmentId: enrollment.id,
        quizId: quiz.id,
        extraAttempts: parsed.data.extraAttempts,
        grantedById: user.id,
      },
    });
    await logAudit({
      actorId: user.id,
      action: "quiz.extra_attempts_granted",
      objectType: "Quiz",
      objectId: quiz.id,
      metadata: { enrollmentId: enrollment.id, extraAttempts: parsed.data.extraAttempts },
    });
    return {};
  } catch (error) {
    if (error instanceof ActionError) {
      return { error: error.message };
    }
    throw error;
  }
}
