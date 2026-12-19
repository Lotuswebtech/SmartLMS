"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { grantExtraAttemptsAction } from "@/lib/quiz/actions";
import { Button } from "@/components/ui/button";

export function GrantAttempts({
  enrollmentId,
  quizzes,
}: {
  enrollmentId: string;
  quizzes: { id: string; title: string }[];
}) {
  const router = useRouter();
  const [quizId, setQuizId] = useState(quizzes[0]?.id ?? "");
  const [extra, setExtra] = useState(1);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (quizzes.length === 0) {
    return null;
  }

  async function grant() {
    setPending(true);
    setError(null);
    setMessage(null);
    const result = await grantExtraAttemptsAction({ enrollmentId, quizId, extraAttempts: extra });
    setPending(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setMessage("Extra attempts granted.");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor={`quiz-${enrollmentId}`}>
          Quiz
        </label>
        <select
          id={`quiz-${enrollmentId}`}
          className="h-8 max-w-40 rounded-lg border bg-transparent px-2 text-sm"
          value={quizId}
          onChange={(event) => setQuizId(event.target.value)}
        >
          {quizzes.map((quiz) => (
            <option key={quiz.id} value={quiz.id}>
              {quiz.title}
            </option>
          ))}
        </select>
        <label className="sr-only" htmlFor={`extra-${enrollmentId}`}>
          Extra attempts
        </label>
        <input
          id={`extra-${enrollmentId}`}
          className="h-8 w-16 rounded-lg border bg-transparent px-2 text-sm"
          type="number"
          min={1}
          max={20}
          value={extra}
          onChange={(event) => setExtra(Number(event.target.value))}
        />
        <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => void grant()}>
          {pending ? "Saving…" : "Grant extra attempts"}
        </Button>
      </div>
      {error ? (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
      {message ? <p className="text-xs">{message}</p> : null}
    </div>
  );
}
