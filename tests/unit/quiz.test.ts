import { describe, expect, it } from "vitest";
import {
  attemptsRemaining,
  bestAttempt,
  canRevealCorrectAnswers,
  gradeQuiz,
  isPassed,
  shuffleItems,
} from "@/lib/domain/quiz";

function questions(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    id: `q${index}`,
    correctOptionId: "a",
  }));
}

function answers(correctCount: number, total: number) {
  const map: Record<string, string> = {};
  for (let index = 0; index < total; index += 1) {
    map[`q${index}`] = index < correctCount ? "a" : "b";
  }
  return map;
}

describe("quiz grading", () => {
  it("scores 7 of 10 as 70 percent and a pass", () => {
    const grade = gradeQuiz(questions(10), answers(7, 10));
    expect(grade.correct).toBe(7);
    expect(grade.scorePercent).toBe(70);
    expect(isPassed(grade.scorePercent, 70)).toBe(true);
  });

  it("scores 6 of 10 as a fail", () => {
    const grade = gradeQuiz(questions(10), answers(6, 10));
    expect(grade.scorePercent).toBe(60);
    expect(isPassed(grade.scorePercent, 70)).toBe(false);
  });

  it("rounds 2 of 3 to 67 percent", () => {
    expect(gradeQuiz(questions(3), answers(2, 3)).scorePercent).toBe(67);
  });

  it("keeps the best score when a later attempt is lower", () => {
    const best = bestAttempt([
      { id: "first", scorePercent: 80 },
      { id: "later", scorePercent: 60 },
    ]);
    expect(best?.id).toBe("first");
  });

  it("counts extra attempts and hides the correct answer until a pass or the last try", () => {
    expect(attemptsRemaining(null, 4, 0)).toBeNull();
    expect(attemptsRemaining(2, 2, 0)).toBe(0);
    expect(attemptsRemaining(2, 2, 1)).toBe(1);
    expect(canRevealCorrectAnswers({ passed: true, attemptsRemaining: 2 })).toBe(true);
    expect(canRevealCorrectAnswers({ passed: false, attemptsRemaining: 0 })).toBe(true);
    expect(canRevealCorrectAnswers({ passed: false, attemptsRemaining: 1 })).toBe(false);
    expect(canRevealCorrectAnswers({ passed: false, attemptsRemaining: null })).toBe(false);
  });

  it("shuffles without dropping questions", () => {
    const items = ["a", "b", "c", "d"];
    const shuffled = shuffleItems(items, () => 0);
    expect(shuffled).toHaveLength(items.length);
    expect(shuffled.sort()).toEqual([...items].sort());
  });
});
