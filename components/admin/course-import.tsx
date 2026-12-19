"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { importCourseAction, validateImportAction } from "@/lib/admin/import-actions";
import type { ImportIssue, ImportPreview } from "@/lib/validation/import";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

const lessonLabels = {
  VIDEO: "Video",
  READING: "Reading",
  PDF: "PDF",
  QUIZ: "Quiz",
} as const;

type Teacher = { id: string; name: string; email: string };

export function CourseImport({ teachers }: { teachers: Teacher[] }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [ownerId, setOwnerId] = useState(teachers[0]?.id ?? "");
  const [errors, setErrors] = useState<ImportIssue[] | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [course, setCourse] = useState<{ id: string; title: string } | null>(null);
  const [pending, setPending] = useState<"check" | "import" | null>(null);
  const [formError, setFormError] = useState("");

  function clearResult() {
    setErrors(null);
    setPreview(null);
    setCourse(null);
    setFormError("");
  }

  async function formData(form: HTMLFormElement): Promise<FormData> {
    const data = new FormData(form);
    data.set("ownerId", ownerId);
    return data;
  }

  async function onCheck(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setPending("check");
    setFormError("");
    setCourse(null);
    try {
      const result = await validateImportAction(await formData(form));
      if (!result.ok) {
        setPreview(null);
        setErrors(result.errors);
        return;
      }
      if (!("preview" in result)) {
        setFormError("The file could not be checked. Nothing was saved.");
        return;
      }
      setErrors(null);
      setPreview(result.preview);
    } catch {
      setPreview(null);
      setFormError("The file could not be checked. Nothing was saved.");
    } finally {
      setPending(null);
    }
  }

  async function onImport(form: HTMLFormElement) {
    setPending("import");
    setFormError("");
    try {
      const result = await importCourseAction(await formData(form));
      if (!result.ok) {
        setPreview(null);
        setErrors(result.errors);
        return;
      }
      if (!("courseId" in result)) {
        setFormError("The course could not be imported. Nothing was saved.");
        return;
      }
      setErrors(null);
      setPreview(null);
      setCourse({ id: result.courseId, title: result.title });
    } catch {
      setFormError("The course could not be imported. Nothing was saved.");
    } finally {
      setPending(null);
    }
  }

  if (teachers.length === 0) {
    return <p>Invite a teacher before importing a course.</p>;
  }

  return (
    <div className="flex flex-col gap-8">
      <form ref={formRef} className="flex max-w-xl flex-col gap-4" onSubmit={onCheck} onChange={clearResult}>
        <div className="flex flex-col gap-2">
          <Label htmlFor="ownerId">Owning teacher</Label>
          <select
            id="ownerId"
            name="ownerId"
            value={ownerId}
            onChange={(event) => setOwnerId(event.target.value)}
            className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
          >
            {teachers.map((teacher) => (
              <option key={teacher.id} value={teacher.id}>
                {teacher.name} ({teacher.email})
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="courseJson">Course JSON</Label>
          <input
            id="courseJson"
            name="courseJson"
            type="file"
            accept=".json,application/json"
            required
            className="block w-full max-w-full text-sm"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="files">Images and PDFs</Label>
          <input id="files" name="files" type="file" accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf" multiple className="block w-full max-w-full text-sm" />
          <p className="text-sm text-muted-foreground">Choose every cover image and PDF named in the JSON file.</p>
        </div>
        <Button type="submit" disabled={pending !== null}>
          {pending === "check" ? "Checking…" : "Check files"}
        </Button>
      </form>

      <div aria-live="polite" className="flex flex-col gap-4">
        {formError ? (
          <p role="alert" className="text-sm text-destructive">
            {formError}
          </p>
        ) : null}

        {errors ? (
          <div role="alert" className="flex flex-col gap-3">
            <h2 className="text-xl font-semibold">Fix these before importing</h2>
            <p className="text-sm">Nothing was saved.</p>
            <ul className="flex list-disc flex-col gap-2 pl-5 text-sm">
              {errors.map((error) => (
                <li key={`${error.path}:${error.message}`}>
                  <code className="text-xs break-all">{error.path}</code>
                  <span> — {error.message}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {preview ? (
          <div className="flex flex-col gap-4">
            <h2 className="text-xl font-semibold">Ready to import</h2>
            <p>
              <span className="font-medium">{preview.title}</span>
              {" · "}
              {preview.moduleCount} {preview.moduleCount === 1 ? "module" : "modules"}
              {" · "}
              {preview.lessonCount} {preview.lessonCount === 1 ? "lesson" : "lessons"}
              {" · "}
              {preview.questionCount} {preview.questionCount === 1 ? "question" : "questions"}
            </p>
            <p className="text-sm text-muted-foreground">Category {preview.category}. The course will be a draft.</p>
            <ol className="flex flex-col gap-3">
              {preview.modules.map((courseModule, moduleIndex) => (
                <li key={`${courseModule.title}-${moduleIndex}`}>
                  <p className="font-medium">
                    {moduleIndex + 1}. {courseModule.title}
                  </p>
                  <ol className="mt-1 flex list-disc flex-col gap-1 pl-5 text-sm">
                    {courseModule.lessons.map((lesson, lessonIndex) => (
                      <li key={`${lesson.title}-${lessonIndex}`}>
                        {lesson.title} ({lessonLabels[lesson.type]})
                      </li>
                    ))}
                  </ol>
                </li>
              ))}
            </ol>
            <Button
              type="button"
              disabled={pending !== null}
              onClick={() => {
                if (formRef.current) void onImport(formRef.current);
              }}
            >
              {pending === "import" ? "Importing…" : "Import course"}
            </Button>
          </div>
        ) : null}

        {course ? (
          <div className="flex flex-col gap-2">
            <h2 className="text-xl font-semibold">Imported as a draft</h2>
            <p>{course.title} is ready for the teacher to review and submit.</p>
            <Link href={`/teach/courses/${course.id}/builder`} className="text-sm font-medium underline">
              Open the course builder
            </Link>
          </div>
        ) : null}
      </div>
    </div>
  );
}
