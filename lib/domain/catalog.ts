import { lessonVisibleToStudents, type StagedFlags } from "@/lib/domain/publishing";

export const CATALOG_PAGE_SIZE = 12;
export const HOME_COURSE_LIMIT = 6;

export type CatalogSort = "newest" | "title";

const SHORT_SEARCH_LENGTH = 3;

/** Full-text search needs a few characters. Shorter terms use a plain text match. */
export function isShortSearch(term: string): boolean {
  const trimmed = term.trim();
  return trimmed.length > 0 && trimmed.length < SHORT_SEARCH_LENGTH;
}

export function escapeIlike(term: string): string {
  return term.replace(/[\\%_]/g, (character) => `\\${character}`);
}

export function parseCatalogSort(value: string | undefined): CatalogSort {
  return value === "title" ? "title" : "newest";
}

export function parseCatalogPage(value: string | undefined): number {
  const page = Number(value);
  if (!Number.isInteger(page) || page < 1) {
    return 1;
  }
  return Math.min(page, 1000);
}

export function formatEstimatedTime(totalMinutes: number): string {
  const minutes = Math.max(0, Math.floor(totalMinutes));
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) {
    return `${rest} min`;
  }
  if (rest === 0) {
    return `${hours} h`;
  }
  return `${hours} h ${rest} min`;
}

export function lessonCountLabel(count: number): string {
  return count === 1 ? "1 lesson" : `${count} lessons`;
}

export function catalogHref(input: {
  categorySlug?: string | null;
  q?: string;
  sort?: CatalogSort;
  page?: number;
}): string {
  const params = new URLSearchParams();
  const q = input.q?.trim();
  if (q) {
    params.set("q", q);
  }
  if (input.sort === "title") {
    params.set("sort", "title");
  }
  if (input.page && input.page > 1) {
    params.set("page", String(input.page));
  }
  const base = input.categorySlug ? `/courses/category/${input.categorySlug}` : "/courses";
  const query = params.toString();
  return query ? `${base}?${query}` : base;
}

type OutlineModule = StagedFlags & {
  lessons: Array<StagedFlags & { id: string; completed?: boolean }>;
};

export function visibleLessonIds(modules: OutlineModule[]): Array<{ id: string; completed: boolean }> {
  return modules.flatMap((module) =>
    module.lessons
      .filter((lesson) => lessonVisibleToStudents(lesson, module))
      .map((lesson) => ({ id: lesson.id, completed: lesson.completed === true })),
  );
}

/** Last opened lesson when it is still visible, otherwise the first incomplete lesson. */
export function continueLessonId(
  lessons: Array<{ id: string; completed: boolean }>,
  lastLessonId: string | null,
): string | null {
  if (lessons.length === 0) {
    return null;
  }
  if (lastLessonId && lessons.some((lesson) => lesson.id === lastLessonId)) {
    return lastLessonId;
  }
  return lessons.find((lesson) => !lesson.completed)?.id ?? lessons[0]?.id ?? null;
}

export function enrollmentIsCurrent(enrollment: { leftAt: Date | null } | null | undefined): boolean {
  return enrollment != null && enrollment.leftAt == null;
}

export function certificateNote(thresholdPercent: number): string {
  return `Earn a certificate when you complete ${thresholdPercent}% of the course and pass the required quizzes.`;
}
