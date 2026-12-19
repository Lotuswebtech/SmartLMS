import { describe, expect, it } from "vitest";
import {
  courseMatchesReviewTab,
  lessonVisibleToStudents,
  newItemIsDraft,
  removalWaitsForReview,
  reviewItemLabel,
  visibleToStudents,
} from "@/lib/domain/publishing";

const live = { isDraft: false, pendingRemoval: false };
const draft = { isDraft: true, pendingRemoval: false };
const removing = { isDraft: false, pendingRemoval: true };

describe("published course updates", () => {
  it("hides drafts and pending removals from students", () => {
    expect(visibleToStudents(live)).toBe(true);
    expect(visibleToStudents(draft)).toBe(false);
    expect(visibleToStudents(removing)).toBe(false);
    expect(lessonVisibleToStudents(live, draft)).toBe(false);
    expect(lessonVisibleToStudents(live, live)).toBe(true);
  });

  it("stages new items and removals only while the course is published", () => {
    expect(newItemIsDraft("PUBLISHED")).toBe(true);
    expect(newItemIsDraft("DRAFT")).toBe(false);
    expect(newItemIsDraft("UNPUBLISHED")).toBe(false);
    expect(removalWaitsForReview("PUBLISHED", live)).toBe(true);
    expect(removalWaitsForReview("PUBLISHED", draft)).toBe(false);
    expect(removalWaitsForReview("CHANGES_REQUESTED", live)).toBe(false);
  });

  it("keeps a published update in the review queue without leaving the published list", () => {
    const update = { status: "PUBLISHED" as const, pendingStructuralChanges: true };
    expect(courseMatchesReviewTab(update, "in_review")).toBe(true);
    expect(courseMatchesReviewTab(update, "published")).toBe(true);
    expect(courseMatchesReviewTab({ status: "IN_REVIEW", pendingStructuralChanges: false }, "in_review")).toBe(true);
    expect(courseMatchesReviewTab({ status: "DRAFT", pendingStructuralChanges: false }, "drafts")).toBe(true);
    expect(reviewItemLabel(update)).toBe("Update for review");
    expect(reviewItemLabel({ status: "IN_REVIEW", pendingStructuralChanges: false })).toBe("In review");
  });
});
