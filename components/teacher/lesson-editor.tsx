"use client";

import { useState } from "react";
import { QuizBuilder } from "@/components/quiz/quiz-builder";
import type { EnrollmentOption, LessonDraft } from "@/components/teacher/course-types";
import { lessonTypeLabel } from "@/components/teacher/course-types";
import { SaveStatus } from "@/components/teacher/save-status";
import { useAutosave } from "@/components/teacher/use-autosave";
import { FileField } from "@/components/settings/file-field";
import { RichTextEditor } from "@/components/settings/rich-text-editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { parseVideoUrl, videoEmbedSrc } from "@/lib/domain/video";
import { publicFilePath } from "@/lib/storage/paths";

export function LessonEditor({
  lesson,
  courseSlug,
  enrollments,
  editable,
  onChange,
  onDelete,
  persist,
}: {
  lesson: LessonDraft;
  courseSlug: string;
  enrollments: EnrollmentOption[];
  editable: boolean;
  onChange: (lesson: LessonDraft) => void;
  onDelete: () => void;
  persist: (lesson: LessonDraft) => Promise<string | undefined>;
}) {
  const [draft, setDraft] = useState(lesson);
  const snapshot = JSON.stringify(draft);
  const { state, message, saveNow } = useAutosave(snapshot, editable, () => {
    if (draft.type === "VIDEO" && draft.videoUrl.trim() && !parseVideoUrl(draft.videoUrl)) {
      return Promise.resolve("We couldn't load this video");
    }
    return persist(draft);
  });

  function update(partial: Partial<LessonDraft>) {
    const next = { ...draft, ...partial };
    setDraft(next);
    onChange(next);
  }

  const parsed = draft.type === "VIDEO" && draft.videoUrl.trim() ? parseVideoUrl(draft.videoUrl) : null;
  const embed = parsed ? videoEmbedSrc(parsed) : null;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">{lessonTypeLabel[draft.type]}</p>
      <label className="flex flex-col gap-1 text-sm font-medium" htmlFor="lesson-title">
        Title
        <Input
          id="lesson-title"
          value={draft.title}
          disabled={!editable}
          maxLength={200}
          onChange={(event) => update({ title: event.target.value })}
          onBlur={() => void saveNow()}
        />
      </label>
      {draft.type !== "QUIZ" ? (
        <label className="flex flex-col gap-1 text-sm font-medium" htmlFor="lesson-minutes">
          Estimated minutes
          <Input
            id="lesson-minutes"
            type="number"
            min={0}
            max={600}
            value={draft.estimatedMinutes}
            disabled={!editable}
            onChange={(event) => update({ estimatedMinutes: Number(event.target.value) || 0 })}
            onBlur={() => void saveNow()}
          />
        </label>
      ) : null}
      {draft.type === "VIDEO" ? (
        <div className="flex flex-col gap-2">
          <label className="flex flex-col gap-1 text-sm font-medium" htmlFor="lesson-video">
            Video address
            <Input
              id="lesson-video"
              value={draft.videoUrl}
              disabled={!editable}
              placeholder="YouTube, Vimeo, or an .mp4 address"
              onChange={(event) => update({ videoUrl: event.target.value })}
              onBlur={() => void saveNow()}
            />
          </label>
          {draft.videoUrl.trim() && !parsed ? (
            <p role="alert" className="text-sm text-destructive">
              {"We couldn't load this video"}
            </p>
          ) : null}
          {embed ? (
            <iframe title={draft.title} src={embed} className="aspect-video w-full rounded-lg border" allowFullScreen />
          ) : null}
          {parsed?.provider === "MP4" ? (
            <video controls src={parsed.url} className="aspect-video w-full rounded-lg border" />
          ) : null}
        </div>
      ) : null}
      {draft.type === "READING" ? (
        <div className="flex flex-col gap-1">
          <span className="text-sm font-medium">Reading</span>
          <RichTextEditor
            value={draft.bodyHtml}
            editable={editable}
            withImages
            onChange={(bodyHtml) => update({ bodyHtml })}
            onBlur={() => void saveNow()}
          />
        </div>
      ) : null}
      {draft.type === "PDF" ? (
        <div className="flex flex-col gap-3">
          <FileField
            kind="pdf"
            label="PDF file"
            value={draft.pdfKey}
            disabled={!editable}
            onChange={(pdfKey) => update({ pdfKey })}
          />
          <div className="flex items-center gap-2">
            <Switch
              id="pdf-download"
              checked={draft.pdfDownloadable}
              disabled={!editable}
              onCheckedChange={(pdfDownloadable) => update({ pdfDownloadable })}
            />
            <Label htmlFor="pdf-download">Allow students to download</Label>
          </div>
          {draft.pdfKey ? (
            <iframe title={draft.title} src={publicFilePath(draft.pdfKey)} className="h-80 w-full rounded-lg border" />
          ) : null}
        </div>
      ) : null}
      {draft.type === "QUIZ" && lesson.quiz ? (
        <QuizBuilder
          courseSlug={courseSlug}
          lessonId={lesson.id}
          initial={lesson.quiz}
          editable={editable}
          enrollments={enrollments}
          onQuestionCount={(questionCount) => onChange({ ...draft, questionCount })}
        />
      ) : null}
      <SaveStatus state={state} message={message} onRetry={() => void saveNow()} />
      <Button type="button" variant="outline" disabled={!editable} onClick={onDelete}>
        {lesson.pendingRemoval ? "Restore lesson" : "Delete lesson"}
      </Button>
    </div>
  );
}
