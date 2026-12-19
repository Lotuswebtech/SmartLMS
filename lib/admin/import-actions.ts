"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { importCourse } from "@/lib/import/course";
import {
  inspectCourseImport,
  type ImportFile,
  type ImportIssue,
  type ImportPreview,
} from "@/lib/validation/import";

const jsonLimit = 1_000_000;

export type ImportActionResult =
  | { ok: true; preview: ImportPreview }
  | { ok: true; courseId: string; title: string }
  | { ok: false; errors: ImportIssue[] };

export async function validateImportAction(formData: FormData): Promise<ImportActionResult> {
  await requireRole(["ADMIN"], "/admin/import");
  const submission = await readSubmission(formData);
  if (!submission.ok) return submission;

  const [owner, categories] = await Promise.all([
    db.user.findFirst({
      where: { id: submission.ownerId, role: "TEACHER", status: "ACTIVE" },
      select: { id: true },
    }),
    db.category.findMany({ select: { slug: true } }),
  ]);
  const inspected = inspectCourseImport(submission.document, {
    categorySlugs: categories.map((category) => category.slug),
    files: submission.files,
  });
  const errors = inspected.ok ? [] : [...inspected.errors];
  if (!owner) {
    errors.unshift({ path: "ownerId", message: "Choose a teacher." });
  }
  if (!owner || !inspected.ok) {
    return { ok: false, errors };
  }
  return { ok: true, preview: inspected.preview };
}

export async function importCourseAction(formData: FormData): Promise<ImportActionResult> {
  const user = await requireRole(["ADMIN"], "/admin/import");
  const submission = await readSubmission(formData);
  if (!submission.ok) return submission;

  const result = await importCourse({
    actorId: user.id,
    ownerId: submission.ownerId,
    fileName: submission.fileName,
    document: submission.document,
    files: submission.files,
  });
  if (!result.ok) return result;

  revalidatePath("/teach/courses");
  revalidatePath("/admin/review");
  return { ok: true, courseId: result.courseId, title: result.title };
}

async function readSubmission(
  formData: FormData,
): Promise<{ ok: true; ownerId: string; fileName: string; document: unknown; files: ImportFile[] } | { ok: false; errors: ImportIssue[] }> {
  const errors: ImportIssue[] = [];
  const ownerId = String(formData.get("ownerId") ?? "").trim();
  if (!ownerId) {
    errors.push({ path: "ownerId", message: "Choose a teacher." });
  }

  const json = formData.get("courseJson");
  if (!(json instanceof File) || json.size === 0) {
    errors.push({ path: "courseJson", message: "Choose a course JSON file." });
  } else if (json.size > jsonLimit) {
    errors.push({ path: "courseJson", message: "The JSON file is too large." });
  }

  const files: ImportFile[] = [];
  for (const entry of formData.getAll("files")) {
    if (!(entry instanceof File) || !entry.name) continue;
    files.push({ name: entry.name, bytes: new Uint8Array(await entry.arrayBuffer()) });
  }

  if (!(json instanceof File)) {
    return { ok: false, errors };
  }

  let document: unknown;
  try {
    document = JSON.parse(await json.text());
  } catch {
    errors.push({ path: "file", message: "The file is not valid JSON." });
  }

  if (errors.length || document === undefined) {
    return { ok: false, errors };
  }

  return { ok: true, ownerId, fileName: json.name || "course.json", document, files };
}
