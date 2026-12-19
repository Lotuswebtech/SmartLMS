"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CertificateDialog } from "@/components/learn/certificate-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { submitQuizAttemptAction, type QuizTakeResult } from "@/lib/quiz/actions";

export type SafeQuizQuestion = {
  id: string;
  text: string;
  options: Array<{ id: string; text: string }>;
};

export function QuizTaker({
  lessonId,
  questions,
  passMark,
  attemptsRemaining,
  bestScorePercent,
  recorded,
  onRecorded,
}: {
  lessonId: string;
  questions: SafeQuizQuestion[];
  passMark: number;
  attemptsRemaining: number | null;
  bestScorePercent: number | null;
  recorded: boolean;
  onRecorded?: (result: QuizTakeResult) => void;
}) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [clientAttemptId, setClientAttemptId] = useState(() => crypto.randomUUID());
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<QuizTakeResult | null>(null);
  const [awardCode, setAwardCode] = useState<string | null>(null);
  const answered = questions.filter((question) => answers[question.id]).length;
  const noAttemptsLeft = recorded && attemptsRemaining === 0 && result == null;

  async function submit() {
    setPending(true);
    setError(null);
    const response = await submitQuizAttemptAction({ lessonId, clientAttemptId, answers });
    setPending(false);
    if (response.error || !response.result) {
      setError(response.error ?? "The quiz could not be submitted.");
      return;
    }
    setResult(response.result);
    onRecorded?.(response.result);
    if (response.result.activity?.certificateJustIssued && response.result.activity.certificateCode) {
      setAwardCode(response.result.activity.certificateCode);
    }
  }

  function retake() {
    setAnswers({});
    setResult(null);
    setError(null);
    setClientAttemptId(crypto.randomUUID());
    setAwardCode(null);
    router.refresh();
  }

  if (noAttemptsLeft) {
    const passedCourse = bestScorePercent != null && bestScorePercent >= passMark;
    return (
      <div className="flex flex-col gap-3">
        {bestScorePercent != null ? <p>Best score: {bestScorePercent}%</p> : null}
        {passedCourse ? <Badge>Pass</Badge> : <p>{"You've used all attempts. Contact your teacher."}</p>}
      </div>
    );
  }

  if (result) {
    const remaining = result.attemptsRemaining;
    const canRetake = !result.recorded || remaining === null || remaining > 0;
    return (
      <div className="flex flex-col gap-4">
        <CertificateDialog
          open={awardCode != null}
          code={awardCode}
          onOpenChange={(open) => {
            if (!open) {
              setAwardCode(null);
            }
          }}
        />
        {!result.recorded ? <p className="text-sm font-medium">Preview. This attempt is not recorded.</p> : null}
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-2xl font-semibold">{result.scorePercent}%</p>
          <Badge variant={result.passed ? "default" : "outline"}>{result.passed ? "Pass" : "Fail"}</Badge>
        </div>
        <p>Pass mark {result.passMark}%</p>
        <p>Best score: {result.bestScorePercent}%</p>
        <ul className="flex flex-col gap-4">
          {result.questions.map((question) => {
            const selected = question.options.find((option) => option.id === question.selectedOptionId);
            const correct = question.options.find((option) => option.id === question.correctOptionId);
            return (
              <li key={question.id} className="rounded-lg border p-3">
                <p className="font-medium">{question.text}</p>
                <p className="mt-1">
                  Your answer: {selected?.text ?? "No answer"} — {question.correct ? "Correct" : "Incorrect"}
                </p>
                {question.explanation ? <p className="mt-1">{question.explanation}</p> : null}
                {!question.correct && correct ? <p className="mt-1">Correct answer: {correct.text}</p> : null}
              </li>
            );
          })}
        </ul>
        {canRetake ? (
          <Button type="button" onClick={retake}>
            Retake
          </Button>
        ) : (
          <p>{"You've used all attempts. Contact your teacher."}</p>
        )}
      </div>
    );
  }

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      {!recorded ? <p className="text-sm font-medium">Preview. This attempt is not recorded.</p> : null}
      {bestScorePercent != null ? <p>Best score: {bestScorePercent}%</p> : null}
      <p>
        {answered} of {questions.length} answered
      </p>
      {questions.map((question, index) => (
        <fieldset key={question.id} className="flex flex-col gap-2 rounded-lg border p-3">
          <legend className="font-medium">
            {index + 1}. {question.text}
          </legend>
          {question.options.map((option) => (
            <label key={option.id} className="flex items-center gap-2">
              <input
                type="radio"
                name={question.id}
                value={option.id}
                checked={answers[question.id] === option.id}
                onChange={() => setAnswers((current) => ({ ...current, [question.id]: option.id }))}
              />
              {option.text}
            </label>
          ))}
        </fieldset>
      ))}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending || answered < questions.length} className="w-fit">
        {pending ? "Submitting…" : "Submit"}
      </Button>
    </form>
  );
}
