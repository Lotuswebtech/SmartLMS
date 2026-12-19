export type CourseReadinessLesson = {
  title: string;
  type: "VIDEO" | "READING" | "PDF" | "QUIZ";
  questionCount: number;
};

export type CourseReadinessInput = {
  summary: string;
  coverImageKey: string | null;
  modules: Array<{
    title: string;
    lessons: CourseReadinessLesson[];
  }>;
};

export function missingSubmitRequirements(course: CourseReadinessInput): string[] {
  const missing: string[] = [];

  if (!course.coverImageKey) {
    missing.push("Add a cover image.");
  }
  if (!course.summary.trim()) {
    missing.push("Add a short summary.");
  }
  if (course.modules.length === 0) {
    missing.push("Add at least one module.");
  }

  for (const courseModule of course.modules) {
    if (courseModule.lessons.length === 0) {
      missing.push(`Add a lesson to “${courseModule.title}”.`);
    }
    for (const lesson of courseModule.lessons) {
      if (lesson.type === "QUIZ" && lesson.questionCount < 1) {
        missing.push(`Add at least one question to “${lesson.title}”.`);
      }
    }
  }

  return missing;
}
