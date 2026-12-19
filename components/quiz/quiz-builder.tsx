"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  type DragEndEvent,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { EnrollmentOption, QuizDraft, QuizQuestionDraft } from "@/components/teacher/course-types";
import { SaveStatus } from "@/components/teacher/save-status";
import { useAutosave } from "@/components/teacher/use-autosave";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { QUIZ_ATTEMPT_EDIT_WARNING } from "@/lib/domain/quiz";
import {
  addQuizQuestionAction,
  deleteQuizQuestionAction,
  grantExtraAttemptsAction,
  reorderQuizQuestionsAction,
  restoreQuizQuestionAction,
  saveQuizQuestionAction,
  updateQuizSettingsAction,
} from "@/lib/quiz/actions";

export function QuizBuilder({
  courseSlug,
  lessonId,
  initial,
  editable,
  enrollments,
  onQuestionCount,
}: {
  courseSlug: string;
  lessonId: string;
  initial: QuizDraft;
  editable: boolean;
  enrollments: EnrollmentOption[];
  onQuestionCount: (count: number) => void;
}) {
  const [settings, setSettings] = useState({
    passMark: initial.passMark,
    maxAttempts: initial.maxAttempts,
    shuffleQuestions: initial.shuffleQuestions,
    requiredForCertificate: initial.requiredForCertificate,
  });
  const [questions, setQuestions] = useState(initial.questions);
  const [error, setError] = useState<string | null>(null);
  const confirmed = useRef(false);
  const settingsSnapshot = JSON.stringify(settings);
  const { state, message, saveNow } = useAutosave(settingsSnapshot, editable, async () => {
    const result = await updateQuizSettingsAction({ quizId: initial.id, ...settings });
    return result.error;
  });
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  async function mutate<T extends { error?: string }>(run: (isConfirmed: boolean) => Promise<T>) {
    const first = await run(confirmed.current);
    if (first.error !== QUIZ_ATTEMPT_EDIT_WARNING) {
      return first;
    }
    if (!window.confirm(QUIZ_ATTEMPT_EDIT_WARNING)) {
      return first;
    }
    confirmed.current = true;
    return run(true);
  }

  async function addQuestion() {
    setError(null);
    const result = await mutate((isConfirmed) => addQuizQuestionAction({ quizId: initial.id, confirmed: isConfirmed }));
    if (result.error || !result.question) {
      setError(result.error ?? "The question could not be added.");
      return;
    }
    const next = [...questions, result.question];
    setQuestions(next);
    onQuestionCount(next.length);
  }

  async function onDragEnd(event: DragEndEvent) {
    if (!editable) {
      return;
    }
    const { active, over } = event;
    if (!over || active.id === over.id) {
      return;
    }
    const oldIndex = questions.findIndex((question) => question.id === active.id);
    const newIndex = questions.findIndex((question) => question.id === over.id);
    if (oldIndex < 0 || newIndex < 0) {
      return;
    }
    const previous = questions;
    const next = arrayMove(questions, oldIndex, newIndex);
    setQuestions(next);
    const result = await mutate((isConfirmed) =>
      reorderQuizQuestionsAction({ quizId: initial.id, ids: next.map((question) => question.id), confirmed: isConfirmed }),
    );
    if (result.error) {
      setQuestions(previous);
      setError(result.error);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm font-medium" htmlFor="quiz-pass-mark">
          Pass mark
          <Input
            id="quiz-pass-mark"
            type="number"
            min={1}
            max={100}
            value={settings.passMark}
            disabled={!editable}
            onChange={(event) => setSettings((current) => ({ ...current, passMark: Number(event.target.value) || 1 }))}
            onBlur={() => void saveNow()}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium" htmlFor="quiz-attempts">
          Max attempts
          <Input
            id="quiz-attempts"
            type="number"
            min={1}
            max={100}
            placeholder="Unlimited"
            value={settings.maxAttempts ?? ""}
            disabled={!editable}
            onChange={(event) =>
              setSettings((current) => ({
                ...current,
                maxAttempts: event.target.value === "" ? null : Number(event.target.value) || 1,
              }))
            }
            onBlur={() => void saveNow()}
          />
        </label>
      </div>
      <div className="flex items-center gap-2">
        <Switch
          id="quiz-shuffle"
          checked={settings.shuffleQuestions}
          disabled={!editable}
          onCheckedChange={(shuffleQuestions) => setSettings((current) => ({ ...current, shuffleQuestions }))}
          onBlur={() => void saveNow()}
        />
        <Label htmlFor="quiz-shuffle">Shuffle questions</Label>
      </div>
      <div className="flex items-center gap-2">
        <Switch
          id="quiz-required"
          checked={settings.requiredForCertificate}
          disabled={!editable}
          onCheckedChange={(requiredForCertificate) => setSettings((current) => ({ ...current, requiredForCertificate }))}
          onBlur={() => void saveNow()}
        />
        <Label htmlFor="quiz-required">Required for certificate</Label>
      </div>
      <SaveStatus state={state} message={message} onRetry={() => void saveNow()} />
      <Button variant="outline" asChild className="w-fit">
        <Link href={`/learn/${courseSlug}/quiz/${lessonId}?preview=1`} target="_blank" rel="noopener noreferrer">
          Preview quiz
        </Link>
      </Button>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={(event) => void onDragEnd(event)}>
        <SortableContext items={questions.map((question) => question.id)} strategy={verticalListSortingStrategy}>
          <ul className="flex flex-col gap-4">
            {questions.map((question, index) => (
              <QuestionCard
                key={question.id}
                index={index}
                question={question}
                editable={editable}
                onSave={async (next) => {
                  const result = await mutate((isConfirmed) => saveQuizQuestionAction({ ...next, confirmed: isConfirmed }));
                  if (!result.error) {
                    setQuestions((current) => current.map((item) => (item.id === next.id ? next : item)));
                  }
                  return result.error;
                }}
                onDelete={async () => {
                  const result = await mutate((isConfirmed) => deleteQuizQuestionAction({ id: question.id, confirmed: isConfirmed }));
                  if (result.error) {
                    setError(result.error);
                    return;
                  }
                  if (result.staged) {
                    setQuestions((current) => {
                      const next = current.map((item) => (item.id === question.id ? { ...item, pendingRemoval: true } : item));
                      onQuestionCount(next.filter((item) => !item.pendingRemoval).length);
                      return next;
                    });
                    return;
                  }
                  const next = questions.filter((item) => item.id !== question.id);
                  setQuestions(next);
                  onQuestionCount(next.filter((item) => !item.pendingRemoval).length);
                }}
                onRestore={async () => {
                  const result = await restoreQuizQuestionAction({ id: question.id });
                  if (result.error) {
                    setError(result.error);
                    return;
                  }
                  setQuestions((current) => {
                    const next = current.map((item) => (item.id === question.id ? { ...item, pendingRemoval: false } : item));
                    onQuestionCount(next.filter((item) => !item.pendingRemoval).length);
                    return next;
                  });
                }}
              />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
      {questions.length === 0 ? <p className="text-sm text-muted-foreground">No questions yet.</p> : null}
      <Button type="button" variant="outline" disabled={!editable} onClick={() => void addQuestion()}>
        Add question
      </Button>
      <ExtraAttempts quizId={initial.id} enrollments={enrollments} editable={editable} />
    </div>
  );
}

function QuestionCard({
  index,
  question,
  editable,
  onSave,
  onDelete,
  onRestore,
}: {
  index: number;
  question: QuizQuestionDraft;
  editable: boolean;
  onSave: (question: QuizQuestionDraft) => Promise<string | undefined>;
  onDelete: () => void;
  onRestore: () => void;
}) {
  const [draft, setDraft] = useState(question);
  const fieldsEditable = editable && !question.pendingRemoval;
  const [error, setError] = useState<string | null>(null);
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: question.id, disabled: !editable });
  const style = { transform: CSS.Transform.toString(transform), transition };

  function update(next: QuizQuestionDraft) {
    setDraft(next);
  }

  async function save(next = draft) {
    setError(null);
    const saveError = await onSave(next);
    if (saveError && saveError !== QUIZ_ATTEMPT_EDIT_WARNING) {
      setError(saveError);
    }
  }

  return (
    <li ref={setNodeRef} style={style} className="flex flex-col gap-3 rounded-lg border p-3">
      <div className="flex items-center justify-between gap-2">
        <button type="button" className="text-sm" aria-label={`Reorder question ${index + 1}`} disabled={!editable} {...attributes} {...listeners}>
          Reorder
        </button>
        <span className="text-sm text-muted-foreground">
          Question {index + 1}
          {question.pendingRemoval ? " · Pending removal" : question.isDraft ? " · Draft" : ""}
        </span>
      </div>
      <label className="flex flex-col gap-1 text-sm font-medium" htmlFor={`question-${question.id}`}>
        Question
        <Textarea
          id={`question-${question.id}`}
          value={draft.text}
          disabled={!fieldsEditable}
          onChange={(event) => update({ ...draft, text: event.target.value })}
          onBlur={() => void save()}
        />
      </label>
      <fieldset className="flex flex-col gap-2" disabled={!fieldsEditable}>
        <legend className="text-sm font-medium">Options</legend>
        {draft.options.map((option) => (
          <div key={option.id} className="flex items-center gap-2">
            <input
              type="radio"
              name={`correct-${question.id}`}
              checked={draft.correctOptionId === option.id}
              aria-label={`Correct answer: ${option.text || "option"}`}
              onChange={() => {
                const next = { ...draft, correctOptionId: option.id };
                update(next);
                void save(next);
              }}
            />
            <Input
              aria-label={`Option text ${option.id}`}
              value={option.text}
              onChange={(event) =>
                update({
                  ...draft,
                  options: draft.options.map((item) => (item.id === option.id ? { ...item, text: event.target.value } : item)),
                })
              }
              onBlur={() => void save()}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!editable || draft.options.length <= 2}
              onClick={() => {
                const options = draft.options.filter((item) => item.id !== option.id);
                const next = {
                  ...draft,
                  options,
                  correctOptionId: options.some((item) => item.id === draft.correctOptionId) ? draft.correctOptionId : options[0]?.id ?? "",
                };
                update(next);
                void save(next);
              }}
            >
              Remove
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-fit"
          disabled={!editable || draft.options.length >= 6}
          onClick={() => {
            const id = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
            const next = { ...draft, options: [...draft.options, { id, text: `Option ${draft.options.length + 1}` }] };
            update(next);
            void save(next);
          }}
        >
          Add option
        </Button>
      </fieldset>
      <label className="flex flex-col gap-1 text-sm font-medium" htmlFor={`explain-${question.id}`}>
        Explanation
        <Textarea
          id={`explain-${question.id}`}
          value={draft.explanation}
          disabled={!fieldsEditable}
          onChange={(event) => update({ ...draft, explanation: event.target.value })}
          onBlur={() => void save()}
        />
      </label>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <Button
        type="button"
        variant="outline"
        disabled={!editable}
        onClick={() => {
          if (question.pendingRemoval) {
            onRestore();
            return;
          }
          const message = question.isDraft
            ? "Delete this question?"
            : "Remove this question? If this course is published, students keep seeing it until an administrator publishes the update.";
          if (window.confirm(message)) {
            void onDelete();
          }
        }}
      >
        {question.pendingRemoval ? "Restore question" : "Delete question"}
      </Button>
    </li>
  );
}

function ExtraAttempts({
  quizId,
  enrollments,
  editable,
}: {
  quizId: string;
  enrollments: EnrollmentOption[];
  editable: boolean;
}) {
  const [enrollmentId, setEnrollmentId] = useState(enrollments[0]?.id ?? "");
  const [extra, setExtra] = useState(1);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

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
  }

  if (!editable) {
    return null;
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg border p-3">
      <p className="text-sm font-medium">Grant extra attempts</p>
      {enrollments.length === 0 ? (
        <p className="text-sm text-muted-foreground">No students are enrolled yet.</p>
      ) : (
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-sm" htmlFor="extra-student">
            Student
            <select
              id="extra-student"
              className="h-8 rounded-lg border border-input bg-transparent px-2 text-sm"
              value={enrollmentId}
              onChange={(event) => setEnrollmentId(event.target.value)}
            >
              {enrollments.map((enrollment) => (
                <option key={enrollment.id} value={enrollment.id}>
                  {enrollment.studentName}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm" htmlFor="extra-count">
            Attempts
            <Input
              id="extra-count"
              type="number"
              min={1}
              max={20}
              value={extra}
              onChange={(event) => setExtra(Number(event.target.value) || 1)}
            />
          </label>
          <Button type="button" disabled={pending} onClick={() => void grant()}>
            {pending ? "Granting…" : "Grant extra attempts"}
          </Button>
        </div>
      )}
      {message ? <p className="text-sm">{message}</p> : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
