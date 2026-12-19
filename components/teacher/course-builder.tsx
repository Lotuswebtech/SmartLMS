"use client";

import { useState } from "react";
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
import { CourseDetailsForm } from "@/components/teacher/course-details-form";
import { LessonEditor } from "@/components/teacher/lesson-editor";
import {
  emptyQuiz,
  lessonTypeLabel,
  newLesson,
  type BuilderCourse,
  type CategoryOption,
  type EnrollmentOption,
  type LessonDraft,
  type LessonTypeName,
  type ModuleDraft,
} from "@/components/teacher/course-types";
import { SaveStatus } from "@/components/teacher/save-status";
import { useAutosave } from "@/components/teacher/use-autosave";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { canEditCourse, courseStatusLabel } from "@/lib/domain/course-status";
import {
  addLessonAction,
  addModuleAction,
  deleteLessonAction,
  deleteModuleAction,
  renameModuleAction,
  reorderOutlineAction,
  restoreLessonAction,
  restoreModuleAction,
  submitCourseAction,
  updateCourseAction,
  updateLessonAction,
} from "@/lib/teacher/course-actions";

type Selection = { kind: "course" } | { kind: "module"; id: string } | { kind: "lesson"; id: string };

const lessonTypes: LessonTypeName[] = ["VIDEO", "READING", "PDF", "QUIZ"];

export function CourseBuilder({
  course,
  modules: initialModules,
  categories,
  enrollments,
}: {
  course: BuilderCourse;
  modules: ModuleDraft[];
  categories: CategoryOption[];
  enrollments: EnrollmentOption[];
}) {
  const [title, setTitle] = useState(course.title);
  const [status, setStatus] = useState(course.status);
  const [modules, setModules] = useState(initialModules);
  const [selection, setSelection] = useState<Selection>({ kind: "course" });
  const [outlineError, setOutlineError] = useState<string | null>(null);
  const [missing, setMissing] = useState<string[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [busy, setBusy] = useState(false);
  const editable = canEditCourse(status);
  const canSubmit = status === "DRAFT" || status === "CHANGES_REQUESTED";
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const selectedModule = selection.kind === "module" ? modules.find((module) => module.id === selection.id) : undefined;
  const selectedLesson =
    selection.kind === "lesson"
      ? modules.flatMap((module) => module.lessons).find((lesson) => lesson.id === selection.id)
      : undefined;

  async function onDragEnd(event: DragEndEvent) {
    if (!editable || busy) {
      return;
    }
    const { active, over } = event;
    if (!over || active.id === over.id) {
      return;
    }
    const activeId = String(active.id);
    const overId = String(over.id);
    const previous = modules;
    const activeModuleIndex = modules.findIndex((module) => module.id === activeId);
    let next = modules;

    if (activeModuleIndex >= 0) {
      const overModuleIndex = moduleIndexFor(modules, overId);
      if (overModuleIndex < 0 || overModuleIndex === activeModuleIndex) {
        return;
      }
      next = arrayMove(modules, activeModuleIndex, overModuleIndex);
    } else {
      const fromIndex = modules.findIndex((module) => module.lessons.some((lesson) => lesson.id === activeId));
      const toIndex = moduleIndexFor(modules, overId);
      if (fromIndex < 0 || toIndex < 0) {
        return;
      }
      next = modules.map((module) => ({ ...module, lessons: [...module.lessons] }));
      const fromLessons = next[fromIndex].lessons;
      const lessonIndex = fromLessons.findIndex((lesson) => lesson.id === activeId);
      const [lesson] = fromLessons.splice(lessonIndex, 1);
      if (!lesson) {
        return;
      }
      const toLessons = next[toIndex].lessons;
      const overLessonIndex = toLessons.findIndex((item) => item.id === overId);
      if (overLessonIndex >= 0) {
        toLessons.splice(overLessonIndex, 0, lesson);
      } else {
        toLessons.push(lesson);
      }
    }

    setModules(next);
    const result = await reorderOutlineAction({
      courseId: course.id,
      modules: next.map((module) => ({ id: module.id, lessonIds: module.lessons.map((lesson) => lesson.id) })),
    });
    if (result.error) {
      setModules(previous);
      setOutlineError(result.error);
    }
  }

  async function addModule() {
    setBusy(true);
    setOutlineError(null);
    const result = await addModuleAction({ courseId: course.id });
    setBusy(false);
    if (result.error || !result.id) {
      setOutlineError(result.error ?? "The module could not be added.");
      return;
    }
    const moduleId = result.id;
    setModules((current) => [
      ...current,
      { id: moduleId, title: "New module", lessons: [], progressCount: 0, isDraft: Boolean(result.staged), pendingRemoval: false },
    ]);
    setSelection({ kind: "module", id: moduleId });
  }

  async function addLesson(moduleId: string, type: LessonTypeName) {
    setBusy(true);
    setOutlineError(null);
    const result = await addLessonAction({ moduleId, type });
    setBusy(false);
    if (result.error || !result.id) {
      setOutlineError(result.error ?? "The lesson could not be added.");
      return;
    }
    const lesson = newLesson(result.id, type);
    lesson.isDraft = Boolean(result.staged);
    if (type === "QUIZ" && result.quizId) {
      lesson.quiz = emptyQuiz(result.quizId);
    }
    setModules((current) =>
      current.map((module) => (module.id === moduleId ? { ...module, lessons: [...module.lessons, lesson] } : module)),
    );
    setSelection({ kind: "lesson", id: lesson.id });
  }

  async function removeModule(module: ModuleDraft) {
    if (module.pendingRemoval) {
      const result = await restoreModuleAction({ id: module.id });
      if (result.error) {
        setOutlineError(result.error);
        return;
      }
      setModules((current) => current.map((item) => (item.id === module.id ? { ...item, pendingRemoval: false } : item)));
      return;
    }
    const staged = status === "PUBLISHED" && !module.isDraft;
    const warning = module.progressCount > 0 ? " Students already have progress on it." : "";
    const message = staged
      ? `Remove “${module.title}”? Students will still see it until an administrator publishes the update.`
      : `Delete “${module.title}”?${warning} This cannot be undone.`;
    if (!window.confirm(message)) {
      return;
    }
    const result = await deleteModuleAction({ id: module.id });
    if (result.error) {
      setOutlineError(result.error);
      return;
    }
    if (result.staged) {
      setModules((current) => current.map((item) => (item.id === module.id ? { ...item, pendingRemoval: true } : item)));
      return;
    }
    setModules((current) => current.filter((item) => item.id !== module.id));
    setSelection({ kind: "course" });
  }

  async function removeLesson(lesson: LessonDraft) {
    if (lesson.pendingRemoval) {
      const result = await restoreLessonAction({ id: lesson.id });
      if (result.error) {
        setOutlineError(result.error);
        return;
      }
      setModules((current) =>
        current.map((module) => ({
          ...module,
          lessons: module.lessons.map((item) => (item.id === lesson.id ? { ...item, pendingRemoval: false } : item)),
        })),
      );
      return;
    }
    const staged = status === "PUBLISHED" && !lesson.isDraft;
    const warning = lesson.progressCount > 0 ? " Students already have progress on it." : "";
    const message = staged
      ? `Remove “${lesson.title}”? Students will still see it until an administrator publishes the update.`
      : `Delete “${lesson.title}”?${warning} This cannot be undone.`;
    if (!window.confirm(message)) {
      return;
    }
    const result = await deleteLessonAction({ id: lesson.id });
    if (result.error) {
      setOutlineError(result.error);
      return;
    }
    if (result.staged) {
      setModules((current) =>
        current.map((module) => ({
          ...module,
          lessons: module.lessons.map((item) => (item.id === lesson.id ? { ...item, pendingRemoval: true } : item)),
        })),
      );
      return;
    }
    setModules((current) =>
      current.map((module) => ({ ...module, lessons: module.lessons.filter((item) => item.id !== lesson.id) })),
    );
    setSelection({ kind: "course" });
  }

  function patchLesson(next: LessonDraft) {
    setModules((current) =>
      current.map((module) => ({
        ...module,
        lessons: module.lessons.map((lesson) => (lesson.id === next.id ? next : lesson)),
      })),
    );
  }

  async function submit() {
    setSubmitting(true);
    setSubmitError(null);
    setMissing([]);
    const result = await submitCourseAction({ courseId: course.id });
    setSubmitting(false);
    if (result.missing && result.missing.length > 0) {
      setMissing(result.missing);
      return;
    }
    if (result.error) {
      setSubmitError(result.error);
      return;
    }
    setStatus("IN_REVIEW");
  }

  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8">
      <div className="flex flex-col gap-3">
        <Link href="/teach/courses" className="text-sm text-muted-foreground hover:underline">
          All courses
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
          <Badge variant="outline">{courseStatusLabel[status]}</Badge>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link href={`/learn/${course.slug}?preview=1`} target="_blank" rel="noopener noreferrer">
              Preview as student
            </Link>
          </Button>
          {canSubmit ? (
            <Button type="button" onClick={() => void submit()} disabled={!editable || submitting}>
              {submitting ? "Submitting…" : "Submit for review"}
            </Button>
          ) : null}
        </div>
        {status === "IN_REVIEW" ? (
          <p role="status" className="rounded-lg border p-4">
            This course is in review. You can edit it again after the admin responds.
          </p>
        ) : null}
        {status === "PUBLISHED" ? (
          <p className="rounded-lg border p-4 text-sm">
            This course is published. Text edits go live immediately. Adding or removing a module, lesson, or question stays hidden from students until an administrator publishes the update.
            {modules.some(
              (module) =>
                module.isDraft ||
                module.pendingRemoval ||
                module.lessons.some(
                  (lesson) =>
                    lesson.isDraft ||
                    lesson.pendingRemoval ||
                    lesson.quiz?.questions.some((question) => question.isDraft || question.pendingRemoval),
                ),
            )
              ? " An update is waiting for an administrator."
              : ""}
          </p>
        ) : null}
        {(status === "CHANGES_REQUESTED" || status === "PUBLISHED") && course.reviewComment ? (
          <div className="rounded-lg border p-4">
            <p className="font-medium">The reviewer asked for changes</p>
            <p className="mt-1 whitespace-pre-wrap">{course.reviewComment}</p>
          </div>
        ) : null}
        {missing.length > 0 ? (
          <div role="alert" className="rounded-lg border p-4">
            <p className="font-medium">This course is not ready to submit</p>
            <ul className="mt-2 list-disc pl-5">
              {missing.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ) : null}
        {submitError ? (
          <p role="alert" className="text-sm text-destructive">
            {submitError}
          </p>
        ) : null}
      </div>

      <div className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant={selection.kind === "course" ? "default" : "outline"} onClick={() => setSelection({ kind: "course" })}>
              Course details
            </Button>
            <Button type="button" variant="outline" disabled={!editable || busy} onClick={() => void addModule()}>
              Add module
            </Button>
          </div>
          {outlineError ? (
            <p role="alert" className="text-sm text-destructive">
              {outlineError}
            </p>
          ) : null}
          {modules.length === 0 ? <p className="text-sm text-muted-foreground">No modules yet.</p> : null}
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={(event) => void onDragEnd(event)}>
            <SortableContext items={modules.map((module) => module.id)} strategy={verticalListSortingStrategy}>
              <ul className="flex flex-col gap-3">
                {modules.map((module) => (
                  <ModuleRow
                    key={module.id}
                    module={module}
                    editable={editable}
                    selected={selection.kind === "module" && selection.id === module.id}
                    selectedLessonId={selection.kind === "lesson" ? selection.id : ""}
                    onSelect={() => setSelection({ kind: "module", id: module.id })}
                    onSelectLesson={(id) => setSelection({ kind: "lesson", id })}
                    onAddLesson={(type) => void addLesson(module.id, type)}
                  />
                ))}
              </ul>
            </SortableContext>
          </DndContext>
        </div>

        <div className="min-w-0 rounded-lg border p-4">
          {selection.kind === "course" ? (
            <CourseDetailsForm
              initial={{
                title: course.title,
                categoryId: course.categoryId,
                summary: course.summary,
                description: course.description,
                learningOutcomes: course.learningOutcomes.length > 0 ? course.learningOutcomes : [""],
                coverImageKey: course.coverImageKey,
                certificateEnabled: course.certificateEnabled,
              }}
              categories={categories}
              editable={editable}
              autosave
              onTitle={setTitle}
              persist={async (fields) => {
                const result = await updateCourseAction({
                  id: course.id,
                  ...fields,
                  learningOutcomes: fields.learningOutcomes.map((item) => item.trim()).filter(Boolean),
                });
                return result.error;
              }}
            />
          ) : null}
          {selectedModule ? (
            <ModuleEditor
              key={selectedModule.id}
              module={selectedModule}
              editable={editable}
              onTitle={(nextTitle) =>
                setModules((current) => current.map((module) => (module.id === selectedModule.id ? { ...module, title: nextTitle } : module)))
              }
              onDelete={() => void removeModule(selectedModule)}
            />
          ) : null}
          {selectedLesson ? (
            <LessonEditor
              key={selectedLesson.id}
              lesson={selectedLesson}
              courseSlug={course.slug}
              enrollments={enrollments}
              editable={editable}
              onChange={patchLesson}
              onDelete={() => void removeLesson(selectedLesson)}
              persist={async (lesson) => {
                const result = await updateLessonAction({
                  id: lesson.id,
                  title: lesson.title,
                  videoUrl: lesson.videoUrl,
                  estimatedMinutes: lesson.estimatedMinutes,
                  bodyHtml: lesson.bodyHtml,
                  pdfKey: lesson.pdfKey,
                  pdfDownloadable: lesson.pdfDownloadable,
                });
                return result.error;
              }}
            />
          ) : null}
          {selection.kind !== "course" && !selectedModule && !selectedLesson ? <p>That item is no longer in the outline.</p> : null}
        </div>
      </div>
    </section>
  );
}

function ModuleEditor({
  module,
  editable,
  onTitle,
  onDelete,
}: {
  module: ModuleDraft;
  editable: boolean;
  onTitle: (title: string) => void;
  onDelete: () => void;
}) {
  const [title, setTitle] = useState(module.title);
  const snapshot = JSON.stringify({ title });
  const { state, message, saveNow } = useAutosave(snapshot, editable, async () => {
    const result = await renameModuleAction({ id: module.id, title });
    return result.error;
  });

  return (
    <div className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm font-medium" htmlFor="module-title">
        Module title
        <Input
          id="module-title"
          value={title}
          disabled={!editable}
          maxLength={200}
          onChange={(event) => {
            setTitle(event.target.value);
            onTitle(event.target.value);
          }}
          onBlur={() => void saveNow()}
        />
      </label>
      <SaveStatus state={state} message={message} onRetry={() => void saveNow()} />
      <Button type="button" variant="outline" disabled={!editable} onClick={onDelete}>
        {module.pendingRemoval ? "Restore module" : "Delete module"}
      </Button>
    </div>
  );
}

function moduleIndexFor(modules: ModuleDraft[], id: string) {
  const direct = modules.findIndex((module) => module.id === id);
  if (direct >= 0) {
    return direct;
  }
  return modules.findIndex((module) => module.lessons.some((lesson) => lesson.id === id));
}

function ModuleRow({
  module,
  editable,
  selected,
  selectedLessonId,
  onSelect,
  onSelectLesson,
  onAddLesson,
}: {
  module: ModuleDraft;
  editable: boolean;
  selected: boolean;
  selectedLessonId: string;
  onSelect: () => void;
  onSelectLesson: (id: string) => void;
  onAddLesson: (type: LessonTypeName) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: module.id, disabled: !editable });
  const style = { transform: CSS.Transform.toString(transform), transition };

  return (
    <li ref={setNodeRef} style={style} className="rounded-lg border p-3">
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="text-sm underline-offset-2 hover:underline"
          aria-label={`Reorder ${module.title}`}
          disabled={!editable}
          {...attributes}
          {...listeners}
        >
          Reorder
        </button>
        <button type="button" className={`min-w-0 flex-1 text-left font-medium ${selected ? "underline" : ""}`} onClick={onSelect}>
          {module.title}
          <StageLabel item={module} />
        </button>
      </div>
      <SortableContext items={module.lessons.map((lesson) => lesson.id)} strategy={verticalListSortingStrategy}>
        <ul className="mt-2 flex flex-col gap-2">
          {module.lessons.map((lesson) => (
            <LessonRow
              key={lesson.id}
              lesson={lesson}
              editable={editable}
              selected={lesson.id === selectedLessonId}
              onSelect={() => onSelectLesson(lesson.id)}
            />
          ))}
        </ul>
      </SortableContext>
      {editable ? (
        <div className="mt-2 flex flex-wrap gap-1">
          {lessonTypes.map((type) => (
            <Button key={type} type="button" size="sm" variant="outline" onClick={() => onAddLesson(type)}>
              Add {lessonTypeLabel[type]}
            </Button>
          ))}
        </div>
      ) : null}
    </li>
  );
}

function StageLabel({ item }: { item: { isDraft: boolean; pendingRemoval: boolean } }) {
  if (item.pendingRemoval) {
    return <span className="text-muted-foreground"> · Pending removal</span>;
  }
  if (item.isDraft) {
    return <span className="text-muted-foreground"> · Draft</span>;
  }
  return null;
}

function LessonRow({
  lesson,
  editable,
  selected,
  onSelect,
}: {
  lesson: LessonDraft;
  editable: boolean;
  selected: boolean;
  onSelect: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: lesson.id, disabled: !editable });
  const style = { transform: CSS.Transform.toString(transform), transition };

  return (
    <li ref={setNodeRef} style={style} className="flex items-center gap-2">
      <button
        type="button"
        className="text-sm underline-offset-2 hover:underline"
        aria-label={`Reorder ${lesson.title}`}
        disabled={!editable}
        {...attributes}
        {...listeners}
      >
        Reorder
      </button>
      <button type="button" className={`min-w-0 flex-1 text-left text-sm ${selected ? "underline" : ""}`} onClick={onSelect}>
        {lesson.title}
        <span className="text-muted-foreground"> · {lessonTypeLabel[lesson.type]}</span>
        <StageLabel item={lesson} />
      </button>
    </li>
  );
}
