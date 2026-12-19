import { describe, expect, it } from "vitest";
import { evaluateCertificate, generateCertificateCode } from "@/lib/domain/certificate";
import { calculateProgress, isLessonComplete, type ProgressLesson } from "@/lib/domain/progress";

function readings(count: number): ProgressLesson[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `lesson-${index}`,
    title: `Lesson ${index + 1}`,
    type: "READING" as const,
    requiredForCertificate: false,
  }));
}

function completedRows(ids: string[]) {
  return ids.map((lessonId) => ({ lessonId, status: "COMPLETED" as const }));
}

describe("calculateProgress", () => {
  it("is 0 when a course has no lessons", () => {
    expect(calculateProgress([], [], [])).toBe(0);
  });

  it("is 35% when 7 of 20 lessons are complete", () => {
    const lessons = readings(20);
    const rows = completedRows(lessons.slice(0, 7).map((lesson) => lesson.id));
    expect(calculateProgress(lessons, rows, [])).toBe(35);
  });

  it("counts a failed required quiz as incomplete and a failed optional quiz as complete", () => {
    const required: ProgressLesson = {
      id: "required",
      title: "Required quiz",
      type: "QUIZ",
      requiredForCertificate: true,
    };
    const optional: ProgressLesson = {
      id: "optional",
      title: "Optional quiz",
      type: "QUIZ",
      requiredForCertificate: false,
    };
    const attempts = [
      { lessonId: "required", passed: false, submitted: true },
      { lessonId: "optional", passed: false, submitted: true },
    ];

    expect(isLessonComplete(required, { lessonId: "required", status: "COMPLETED" }, attempts)).toBe(false);
    expect(isLessonComplete(optional, undefined, attempts)).toBe(true);
    expect(calculateProgress([required, optional], [], attempts)).toBe(50);
  });
});

describe("evaluateCertificate", () => {
  const required = [{ lessonId: "quiz", title: "Safety quiz" }];
  const passed = [{ lessonId: "quiz", passed: true }];

  it("is eligible at 75% when every required quiz is passed", () => {
    const lessons = readings(19).concat([
      { id: "quiz", title: "Safety quiz", type: "QUIZ", requiredForCertificate: true },
    ]);
    const rows = completedRows(lessons.slice(0, 14).map((lesson) => lesson.id));
    const attempts = [{ lessonId: "quiz", passed: true, submitted: true }];
    expect(calculateProgress(lessons, rows, attempts)).toBe(75);

    expect(
      evaluateCertificate({
        certificateEnabled: true,
        progressPercent: 75,
        thresholdPercent: 75,
        requiredQuizzes: required,
        attempts: passed,
      }),
    ).toEqual({ eligible: true, missingQuizzes: [] });
  });

  it("names the required quiz that is still not passed at 80%", () => {
    const lessons = readings(19).concat([
      { id: "quiz", title: "Safety quiz", type: "QUIZ", requiredForCertificate: true },
    ]);
    const rows = completedRows(lessons.slice(0, 16).map((lesson) => lesson.id));
    expect(calculateProgress(lessons, rows, [])).toBe(80);

    const decision = evaluateCertificate({
      certificateEnabled: true,
      progressPercent: 80,
      thresholdPercent: 75,
      requiredQuizzes: required,
      attempts: [],
    });
    expect(decision.eligible).toBe(false);
    expect(decision.reason).toBe("QUIZZES_NOT_PASSED");
    expect(decision.missingQuizzes).toEqual(required);
  });

  it("is not eligible at 70% even when every required quiz is passed", () => {
    const lessons = readings(20);
    expect(calculateProgress(lessons, completedRows(lessons.slice(0, 14).map((lesson) => lesson.id)), [])).toBe(70);

    expect(
      evaluateCertificate({
        certificateEnabled: true,
        progressPercent: 70,
        thresholdPercent: 75,
        requiredQuizzes: required,
        attempts: passed,
      }),
    ).toMatchObject({ eligible: false, reason: "BELOW_THRESHOLD" });
  });

  it("reads the threshold, so 75% fails an 80% setting", () => {
    expect(
      evaluateCertificate({
        certificateEnabled: true,
        progressPercent: 75,
        thresholdPercent: 80,
        requiredQuizzes: required,
        attempts: passed,
      }),
    ).toMatchObject({ eligible: false, reason: "BELOW_THRESHOLD" });
  });

  it("is never eligible when certificates are turned off", () => {
    expect(
      evaluateCertificate({
        certificateEnabled: false,
        progressPercent: 100,
        thresholdPercent: 75,
        requiredQuizzes: required,
        attempts: passed,
      }),
    ).toEqual({ eligible: false, missingQuizzes: [], reason: "DISABLED" });
  });
});

describe("generateCertificateCode", () => {
  it("uses the SL-XXXX-XXXX shape and skips ambiguous characters", () => {
    const codes = new Set<string>();
    for (let index = 0; index < 40; index += 1) {
      const code = generateCertificateCode();
      expect(code).toMatch(/^SL-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$/);
      expect(code).not.toMatch(/[01IO]/);
      codes.add(code);
    }
    expect(codes.size).toBe(40);
  });
});
