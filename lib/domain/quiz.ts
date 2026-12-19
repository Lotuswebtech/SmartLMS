export const QUIZ_ATTEMPT_EDIT_WARNING = "Students have taken this quiz. Their past scores won't change.";

export type QuizAnswerMap = Record<string, string>;

export type GradedQuestion = {
  questionId: string;
  selectedOptionId: string | null;
  correct: boolean;
};

export type QuizGrade = {
  correct: number;
  total: number;
  scorePercent: number;
  perQuestion: GradedQuestion[];
};

export function gradeQuiz(
  questions: Array<{ id: string; correctOptionId: string }>,
  answers: QuizAnswerMap,
): QuizGrade {
  const perQuestion = questions.map((question) => {
    const selectedOptionId = answers[question.id] ?? null;
    return {
      questionId: question.id,
      selectedOptionId,
      correct: selectedOptionId === question.correctOptionId,
    };
  });
  const total = perQuestion.length;
  const correct = perQuestion.filter((question) => question.correct).length;
  const scorePercent = total === 0 ? 0 : Math.round((correct / total) * 100);
  return { correct, total, scorePercent, perQuestion };
}

export function isPassed(scorePercent: number, passMark: number): boolean {
  return scorePercent >= passMark;
}

export function bestAttempt<T extends { scorePercent: number }>(attempts: T[]): T | null {
  if (attempts.length === 0) {
    return null;
  }
  return attempts.reduce((best, attempt) => (attempt.scorePercent > best.scorePercent ? attempt : best));
}

/** Null means attempts are unlimited. */
export function attemptsRemaining(maxAttempts: number | null, used: number, extraGranted: number): number | null {
  if (maxAttempts == null) {
    return null;
  }
  return Math.max(0, maxAttempts + extraGranted - used);
}

export function canRevealCorrectAnswers(input: { passed: boolean; attemptsRemaining: number | null }): boolean {
  if (input.passed) {
    return true;
  }
  return input.attemptsRemaining === 0;
}

export function shuffleItems<T>(items: T[], random: () => number = Math.random): T[] {
  const next = [...items];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    const current = next[index];
    next[index] = next[swapIndex] as T;
    next[swapIndex] = current as T;
  }
  return next;
}
