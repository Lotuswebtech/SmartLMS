"use client";

import { useState, type FormEvent } from "react";
import type { CategoryOption, CourseFields } from "@/components/teacher/course-types";
import { SaveStatus } from "@/components/teacher/save-status";
import { useAutosave } from "@/components/teacher/use-autosave";
import { FileField } from "@/components/settings/file-field";
import { RichTextEditor } from "@/components/settings/rich-text-editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

const fieldClass =
  "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50";

export function CourseDetailsForm({
  initial,
  categories,
  editable,
  autosave,
  submitLabel,
  persist,
  onTitle,
}: {
  initial: CourseFields;
  categories: CategoryOption[];
  editable: boolean;
  autosave: boolean;
  submitLabel?: string;
  persist: (fields: CourseFields) => Promise<string | undefined>;
  onTitle?: (title: string) => void;
}) {
  const [draft, setDraft] = useState(initial);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const snapshot = JSON.stringify(draft);
  const { state, message, saveNow } = useAutosave(snapshot, autosave && editable, () => persist(draft));

  function update(partial: Partial<CourseFields>) {
    const next = { ...draft, ...partial };
    setDraft(next);
    if (partial.title !== undefined) {
      onTitle?.(next.title);
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setSubmitError(null);
    const error = await persist({
      ...draft,
      learningOutcomes: draft.learningOutcomes.map((item) => item.trim()).filter(Boolean),
    });
    setPending(false);
    if (error) {
      setSubmitError(error);
    }
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit}>
      <label className="flex flex-col gap-1 text-sm font-medium" htmlFor="course-title">
        Title
        <Input
          id="course-title"
          value={draft.title}
          disabled={!editable}
          maxLength={200}
          onChange={(event) => update({ title: event.target.value })}
          onBlur={() => void saveNow()}
          required
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium" htmlFor="course-category">
        Category
        <select
          id="course-category"
          className={fieldClass}
          value={draft.categoryId}
          disabled={!editable}
          onChange={(event) => update({ categoryId: event.target.value })}
          onBlur={() => void saveNow()}
        >
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium" htmlFor="course-summary">
        Summary
        <Input
          id="course-summary"
          value={draft.summary}
          disabled={!editable}
          maxLength={200}
          onChange={(event) => update({ summary: event.target.value })}
          onBlur={() => void saveNow()}
        />
        <span className="font-normal text-muted-foreground">{draft.summary.length}/200</span>
      </label>
      <div className="flex flex-col gap-1">
        <span className="text-sm font-medium">Description</span>
        <RichTextEditor
          value={draft.description}
          editable={editable}
          onChange={(description) => update({ description })}
          onBlur={() => void saveNow()}
        />
      </div>
      <fieldset className="flex flex-col gap-2" disabled={!editable}>
        <legend className="text-sm font-medium">What you’ll learn</legend>
        {draft.learningOutcomes.map((outcome, index) => (
          <div key={index} className="flex gap-2">
            <Input
              aria-label={`Outcome ${index + 1}`}
              value={outcome}
              maxLength={200}
              onChange={(event) => {
                const learningOutcomes = [...draft.learningOutcomes];
                learningOutcomes[index] = event.target.value;
                update({ learningOutcomes });
              }}
              onBlur={() => void saveNow()}
            />
            <Button
              type="button"
              variant="outline"
              disabled={!editable}
              onClick={() => update({ learningOutcomes: draft.learningOutcomes.filter((_, item) => item !== index) })}
            >
              Remove
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          disabled={!editable || draft.learningOutcomes.length >= 8}
          onClick={() => update({ learningOutcomes: [...draft.learningOutcomes, ""] })}
        >
          Add outcome
        </Button>
      </fieldset>
      <FileField
        kind="cover"
        label="Cover image"
        value={draft.coverImageKey}
        disabled={!editable}
        previewClassName="h-32 w-full max-w-sm object-cover"
        onChange={(coverImageKey) => update({ coverImageKey })}
      />
      <div className="flex items-center gap-2">
        <Switch
          id="course-certificate"
          checked={draft.certificateEnabled}
          disabled={!editable}
          onCheckedChange={(certificateEnabled) => update({ certificateEnabled })}
        />
        <Label htmlFor="course-certificate">Offer a certificate</Label>
      </div>
      {autosave ? <SaveStatus state={state} message={message} onRetry={() => void saveNow()} /> : null}
      {submitError ? (
        <p role="alert" className="text-sm text-destructive">
          {submitError}
        </p>
      ) : null}
      {submitLabel ? (
        <Button type="submit" disabled={!editable || pending || categories.length === 0}>
          {pending ? "Saving…" : submitLabel}
        </Button>
      ) : null}
    </form>
  );
}
