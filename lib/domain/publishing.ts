import { courseStatusLabel, type CourseStatusName } from "@/lib/domain/course-status";

export type StagedFlags = {
  isDraft: boolean;
  pendingRemoval: boolean;
};

export type ReviewTab = "in_review" | "published" | "unpublished" | "changes_requested" | "drafts";

export const reviewTabs: Array<{ id: ReviewTab; label: string }> = [
  { id: "in_review", label: "In review" },
  { id: "published", label: "Published" },
  { id: "unpublished", label: "Unpublished" },
  { id: "changes_requested", label: "Changes requested" },
  { id: "drafts", label: "Drafts" },
];

/** Students see the item that is already published, not a pending add or removal. */
export function visibleToStudents(item: StagedFlags): boolean {
  return !item.isDraft && !item.pendingRemoval;
}

export function lessonVisibleToStudents(lesson: StagedFlags, courseModule: StagedFlags): boolean {
  return visibleToStudents(courseModule) && visibleToStudents(lesson);
}

/** New modules, lessons, and questions on a published course stay hidden until an admin publishes them. */
export function newItemIsDraft(status: CourseStatusName): boolean {
  return status === "PUBLISHED";
}

/** A live item on a published course is marked for removal instead of deleted. */
export function removalWaitsForReview(status: CourseStatusName, item: StagedFlags): boolean {
  return status === "PUBLISHED" && visibleToStudents(item);
}

export function courseMatchesReviewTab(
  course: { status: CourseStatusName; pendingStructuralChanges: boolean },
  tab: ReviewTab,
): boolean {
  if (tab === "in_review") {
    return course.status === "IN_REVIEW" || (course.status === "PUBLISHED" && course.pendingStructuralChanges);
  }
  if (tab === "published") {
    return course.status === "PUBLISHED";
  }
  if (tab === "unpublished") {
    return course.status === "UNPUBLISHED";
  }
  if (tab === "changes_requested") {
    return course.status === "CHANGES_REQUESTED";
  }
  return course.status === "DRAFT";
}

export function reviewItemLabel(course: { status: CourseStatusName; pendingStructuralChanges: boolean }): string {
  if (course.status === "PUBLISHED" && course.pendingStructuralChanges) {
    return "Update for review";
  }
  return courseStatusLabel[course.status];
}

export function isReviewTab(value: string): value is ReviewTab {
  return reviewTabs.some((tab) => tab.id === value);
}
