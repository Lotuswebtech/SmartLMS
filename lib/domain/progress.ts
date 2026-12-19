import { lessonVisibleToStudents } from "@/lib/domain/publishing";

export type ProgressLessonType = "VIDEO" | "READING" | "PDF" | "QUIZ";

export type ProgressLesson = {
  id: string;
  title: string;
  type: ProgressLessonType;
  requiredForCertificate: boolean;
};

export type ProgressRow = {
  lessonId: string;
  status: "NOT_STARTED" | "COMPLETED";
};

export type ProgressAttempt = {
  lessonId: string;
  passed: boolean;
  submitted: boolean;
};

type OutlineModule = {
  isDraft: boolean;
  pendingRemoval: boolean;
  lessons: Array<{
    id: string;
    title: string;
    type: ProgressLessonType;
    isDraft: boolean;
    pendingRemoval: boolean;
    quiz: { requiredForCertificate: boolean } | null;
  }>;
};

/** Lessons a student can see, in module and lesson order. */
export function progressLessons(modules: OutlineModule[]): ProgressLesson[] {
  return modules.flatMap((module) =>
    module.lessons
      .filter((lesson) => lessonVisibleToStudents(lesson, module))
      .map((lesson) => ({
        id: lesson.id,
        title: lesson.title,
        type: lesson.type,
        requiredForCertificate: lesson.type === "QUIZ" && (lesson.quiz?.requiredForCertificate ?? false),
      })),
  );
}

/**
 * A required quiz counts only after a passing attempt.
 * An optional quiz counts after the first submitted attempt, pass or fail.
 * Other lessons count when their progress row is completed.
 */
export function isLessonComplete(
  lesson: ProgressLesson,
  lessonProgress: ProgressRow | undefined,
  quizAttempts: ProgressAttempt[],
): boolean {
  if (lesson.type !== "QUIZ") {
    return lessonProgress?.status === "COMPLETED";
  }
  const submitted = quizAttempts.filter((attempt) => attempt.lessonId === lesson.id && attempt.submitted);
  if (lesson.requiredForCertificate) {
    return submitted.some((attempt) => attempt.passed);
  }
  return submitted.length > 0;
}

/** floor(completed / total × 100). A course with no visible lessons is 0. */
export function calculateProgress(
  lessons: ProgressLesson[],
  progressRows: ProgressRow[],
  attempts: ProgressAttempt[],
): number {
  if (lessons.length === 0) {
    return 0;
  }
  const byLesson = new Map(progressRows.map((row) => [row.lessonId, row]));
  const completed = lessons.filter((lesson) => isLessonComplete(lesson, byLesson.get(lesson.id), attempts)).length;
  return Math.floor((completed / lessons.length) * 100);
}
