import { expect, it } from "vitest";
import { continueLessonId, visibleLessonIds } from "@/lib/domain/catalog";
import { evaluateCertificate, quizzesBlockingCertificate } from "@/lib/domain/certificate";
import { brandingCss, contrastRatio } from "@/lib/domain/color";
import { missingSubmitRequirements } from "@/lib/domain/course-readiness";
import { canTransition } from "@/lib/domain/course-status";
import {
  averageProgress,
  averageScore,
  csvCell,
  fillWeeks,
  passRate,
  resolveDateRange,
} from "@/lib/domain/metrics";
import { progressLessons } from "@/lib/domain/progress";
import { courseMatchesReviewTab, isReviewTab, reviewItemLabel } from "@/lib/domain/publishing";
import { bestAttempt } from "@/lib/domain/quiz";
import { validateUpload } from "@/lib/domain/uploads";
import { parseVideoUrl, videoEmbedSrc } from "@/lib/domain/video";
import { addWatchSegment } from "@/lib/domain/watch";

it("covers the remaining domain branches used by reports, review, and uploads", () => {
  expect(averageProgress(0, 0)).toBeNull();
  expect(averageScore(0, 0)).toBeNull();
  expect(passRate(0, 0)).toBeNull();
  expect(csvCell(null)).toBe("");
  expect(csvCell("=1+1")).toBe("'=1+1");
  expect(fillWeeks([], null, null)).toEqual([]);
  expect(fillWeeks([], new Date("2024-01-01T00:00:00.000Z"), new Date("2026-01-01T00:00:00.000Z"))).toHaveLength(61);
  expect(resolveDateRange("custom", "nope", "2026-12-01", new Date("2026-12-15T00:00:00.000Z")).preset).toBe("30d");

  expect(brandingCss("#fff")).toBe("");
  expect(contrastRatio("#zzzzzz", "#ffffff")).toBe(21);
  expect(parseVideoUrl("")).toBeNull();
  expect(parseVideoUrl("http://[")).toBeNull();
  expect(parseVideoUrl("https://www.youtube.com/watch")).toBeNull();
  expect(parseVideoUrl("https://www.youtube.com/embed/short")).toBeNull();
  expect(parseVideoUrl("https://vimeo.com/abc")).toBeNull();
  expect(videoEmbedSrc({ provider: "VIMEO", id: "76979871" })).toContain("player.vimeo.com");

  expect(validateUpload("zip", new Uint8Array([1]))).toEqual({ ok: false, error: "Choose a supported file type." });
  expect(validateUpload("pdf", new Uint8Array([1, 2, 3, 4])).ok).toBe(false);
  const ico = new Uint8Array([0x00, 0x00, 0x01, 0x00]);
  expect(validateUpload("favicon", ico).ok).toBe(true);
  const hugeIcon = new Uint8Array(256 * 1024 + 8);
  hugeIcon.set(ico);
  expect(validateUpload("favicon", hugeIcon).ok).toBe(false);

  expect(canTransition("DRAFT", "DRAFT", "ADMIN")).toBe(false);
  expect(canTransition("DRAFT", "PUBLISHED", "STUDENT")).toBe(false);
  expect(missingSubmitRequirements({ summary: "Ready", coverImageKey: "covers/a.png", modules: [{ title: "Empty", lessons: [] }] })).toEqual([
    "Add a lesson to “Empty”.",
  ]);
  expect(progressLessons([{ isDraft: false, pendingRemoval: false, lessons: [{ id: "l", title: "Read", type: "READING", isDraft: false, pendingRemoval: false, quiz: null }] }])).toEqual([
    { id: "l", title: "Read", type: "READING", requiredForCertificate: false },
  ]);
  expect(courseMatchesReviewTab({ status: "PUBLISHED", pendingStructuralChanges: false }, "published")).toBe(true);
  expect(courseMatchesReviewTab({ status: "UNPUBLISHED", pendingStructuralChanges: false }, "unpublished")).toBe(true);
  expect(courseMatchesReviewTab({ status: "CHANGES_REQUESTED", pendingStructuralChanges: false }, "changes_requested")).toBe(true);
  expect(courseMatchesReviewTab({ status: "DRAFT", pendingStructuralChanges: false }, "drafts")).toBe(true);
  expect(reviewItemLabel({ status: "PUBLISHED", pendingStructuralChanges: true })).toBe("Update for review");
  expect(isReviewTab("nope")).toBe(false);

  expect(visibleLessonIds([])).toEqual([]);
  expect(continueLessonId([], null)).toBeNull();
  expect(continueLessonId([{ id: "a", completed: true }], "missing")).toBe("a");
  expect(bestAttempt([])).toBeNull();
  expect(addWatchSegment([], Number.NaN, 1)).toEqual([]);

  const decision = evaluateCertificate({
    certificateEnabled: true,
    progressPercent: 80,
    thresholdPercent: 75,
    requiredQuizzes: [{ lessonId: "q", title: "Quiz" }],
    attempts: [{ lessonId: "q", passed: true }],
  });
  expect(quizzesBlockingCertificate(decision)).toEqual([]);
});
