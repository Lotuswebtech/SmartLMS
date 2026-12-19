import { randomInt } from "node:crypto";

/** Unambiguous alphabet: no 0, O, 1, or I. */
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export type CertificateReason = "BELOW_THRESHOLD" | "QUIZZES_NOT_PASSED" | "DISABLED";

export type RequiredQuiz = {
  lessonId: string;
  title: string;
};

export type CertificateAttempt = {
  lessonId: string;
  passed: boolean;
};

export type CertificateDecision = {
  eligible: boolean;
  missingQuizzes: RequiredQuiz[];
  reason?: CertificateReason;
};

export function evaluateCertificate(input: {
  certificateEnabled: boolean;
  progressPercent: number;
  thresholdPercent: number;
  requiredQuizzes: RequiredQuiz[];
  attempts: CertificateAttempt[];
}): CertificateDecision {
  if (!input.certificateEnabled) {
    return { eligible: false, missingQuizzes: [], reason: "DISABLED" };
  }

  const missingQuizzes = input.requiredQuizzes.filter(
    (quiz) => !input.attempts.some((attempt) => attempt.lessonId === quiz.lessonId && attempt.passed),
  );

  if (input.progressPercent < input.thresholdPercent) {
    return { eligible: false, missingQuizzes, reason: "BELOW_THRESHOLD" };
  }
  if (missingQuizzes.length > 0) {
    return { eligible: false, missingQuizzes, reason: "QUIZZES_NOT_PASSED" };
  }
  return { eligible: true, missingQuizzes: [] };
}

/** Quizzes to mention when progress is already high enough and a required quiz is still open. */
export function quizzesBlockingCertificate(decision: CertificateDecision): RequiredQuiz[] {
  return decision.reason === "QUIZZES_NOT_PASSED" ? decision.missingQuizzes : [];
}

/** SL-XXXX-XXXX, using the unambiguous alphabet. */
export function generateCertificateCode(): string {
  const chars = Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  return `SL-${chars.slice(0, 4)}-${chars.slice(4)}`;
}
