export const courseStatuses = [
  "DRAFT",
  "IN_REVIEW",
  "CHANGES_REQUESTED",
  "PUBLISHED",
  "UNPUBLISHED",
] as const;

export type CourseStatusName = (typeof courseStatuses)[number];

export type CourseRoleName = "STUDENT" | "TEACHER" | "ADMIN";

export const courseStatusLabel: Record<CourseStatusName, string> = {
  DRAFT: "Draft",
  IN_REVIEW: "In review",
  CHANGES_REQUESTED: "Changes requested",
  PUBLISHED: "Published",
  UNPUBLISHED: "Unpublished",
};

const teacherSubmit: Array<[CourseStatusName, CourseStatusName]> = [
  ["DRAFT", "IN_REVIEW"],
  ["CHANGES_REQUESTED", "IN_REVIEW"],
];

const adminTransitions: Array<[CourseStatusName, CourseStatusName]> = [
  ...teacherSubmit,
  ["IN_REVIEW", "PUBLISHED"],
  ["IN_REVIEW", "CHANGES_REQUESTED"],
  ["PUBLISHED", "UNPUBLISHED"],
  ["UNPUBLISHED", "PUBLISHED"],
];

export function canTransition(from: CourseStatusName, to: CourseStatusName, role: CourseRoleName): boolean {
  if (from === to) {
    return false;
  }
  const allowed = role === "ADMIN" ? adminTransitions : role === "TEACHER" ? teacherSubmit : [];
  return allowed.some(([start, end]) => start === from && end === to);
}

/** Teachers can edit every status except a course that is waiting on an admin. */
export function canEditCourse(status: CourseStatusName): boolean {
  return status !== "IN_REVIEW";
}

/** Preview and teacher or admin activity is never stored as student progress. */
export function shouldRecordLearningActivity(role: CourseRoleName): boolean {
  return role === "STUDENT";
}
