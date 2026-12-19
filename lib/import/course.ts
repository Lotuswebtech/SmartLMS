import { nanoid } from "nanoid";
import type { Prisma } from "@prisma/client";
import { logAudit } from "@/lib/audit";
import { db } from "@/lib/db";
import { slugify } from "@/lib/domain/slug";
import { validateUpload } from "@/lib/domain/uploads";
import { sanitizeRichText } from "@/lib/sanitize";
import { deleteObject, putObject } from "@/lib/storage";
import { uploadFolder } from "@/lib/storage/paths";
import {
  inspectCourseImport,
  type ImportFile,
  type ImportIssue,
  type ImportPlan,
} from "@/lib/validation/import";

export type ImportResult =
  | { ok: true; courseId: string; title: string }
  | { ok: false; errors: ImportIssue[] };

export async function importCourse(input: {
  actorId: string;
  ownerId: string;
  fileName: string;
  document: unknown;
  files: ImportFile[];
}): Promise<ImportResult> {
  const [owner, categories] = await Promise.all([
    db.user.findFirst({
      where: { id: input.ownerId, role: "TEACHER", status: "ACTIVE" },
      select: { id: true },
    }),
    db.category.findMany({ select: { id: true, slug: true } }),
  ]);

  const inspected = inspectCourseImport(input.document, {
    categorySlugs: categories.map((category) => category.slug),
    files: input.files,
  });
  const errors = inspected.ok ? [] : [...inspected.errors];
  if (!owner) {
    errors.unshift({ path: "ownerId", message: "Choose a teacher." });
  }
  if (!owner || !inspected.ok) {
    return { ok: false, errors };
  }

  const category = categories.find((item) => item.slug === inspected.plan.categorySlug);
  if (!category) {
    return {
      ok: false,
      errors: [{ path: "course.category", message: `Unknown category '${inspected.plan.categorySlug}'.` }],
    };
  }

  const uploaded: string[] = [];
  try {
    const coverKey = inspected.plan.coverFileName
      ? await storeNamedFile("cover", inspected.plan.coverFileName, input.files, uploaded)
      : null;
    const pdfKeys = new Map<string, string>();
    for (const lesson of inspected.plan.modules.flatMap((courseModule) => courseModule.lessons)) {
      if (lesson.type !== "PDF" || pdfKeys.has(lesson.pdfFileName)) continue;
      pdfKeys.set(lesson.pdfFileName, await storeNamedFile("pdf", lesson.pdfFileName, input.files, uploaded));
    }

    const courseId = await db.$transaction(async (tx) => {
      const course = await tx.course.create({
        data: {
          ownerId: owner.id,
          categoryId: category.id,
          title: inspected.plan.title,
          slug: await uniqueSlug(tx, inspected.plan.title),
          summary: inspected.plan.summary,
          description: sanitizeRichText(inspected.plan.description),
          learningOutcomes: inspected.plan.learningOutcomes,
          coverImageKey: coverKey,
          certificateEnabled: inspected.plan.certificateEnabled,
          priceCents: 0,
          status: "DRAFT",
        },
        select: { id: true },
      });

      for (const [moduleIndex, courseModule] of inspected.plan.modules.entries()) {
        const createdModule = await tx.module.create({
          data: { courseId: course.id, title: courseModule.title, position: moduleIndex },
          select: { id: true },
        });
        for (const [lessonIndex, lesson] of courseModule.lessons.entries()) {
          await createLesson(tx, createdModule.id, lessonIndex, lesson, pdfKeys);
        }
      }

      const lessonCount = inspected.plan.modules.reduce((sum, courseModule) => sum + courseModule.lessons.length, 0);
      const questionCount = inspected.plan.modules.reduce(
        (sum, courseModule) =>
          sum +
          courseModule.lessons.reduce(
            (lessonSum, lesson) => lessonSum + (lesson.type === "QUIZ" ? lesson.quiz.questions.length : 0),
            0,
          ),
        0,
      );
      await logAudit(
        {
          actorId: input.actorId,
          action: "course.imported",
          objectType: "Course",
          objectId: course.id,
          metadata: {
            fileName: input.fileName.slice(0, 200),
            moduleCount: inspected.plan.modules.length,
            lessonCount,
            questionCount,
          },
        },
        tx,
      );
      return course.id;
    });

    return { ok: true, courseId, title: inspected.plan.title };
  } catch (error) {
    await Promise.all(uploaded.map((key) => deleteObject(key).catch(() => undefined)));
    console.error("Course import failed", error);
    return {
      ok: false,
      errors: [{ path: "file", message: "The import could not be saved. Nothing was kept." }],
    };
  }
}

async function createLesson(
  tx: Prisma.TransactionClient,
  moduleId: string,
  position: number,
  lesson: ImportPlan["modules"][number]["lessons"][number],
  pdfKeys: Map<string, string>,
): Promise<void> {
  const created = await tx.lesson.create({
    data: {
      moduleId,
      title: lesson.title,
      type: lesson.type,
      position,
      estimatedMinutes: lesson.estimatedMinutes,
      videoUrl: lesson.type === "VIDEO" ? lesson.videoUrl : null,
      videoProvider: lesson.type === "VIDEO" ? lesson.provider : null,
      bodyHtml: lesson.type === "READING" ? sanitizeRichText(lesson.bodyHtml) : null,
      pdfKey: lesson.type === "PDF" ? requiredPdfKey(pdfKeys, lesson.pdfFileName) : null,
      pdfDownloadable: lesson.type === "PDF" ? lesson.pdfDownloadable : true,
    },
    select: { id: true },
  });

  if (lesson.type !== "QUIZ") return;

  const quiz = await tx.quiz.create({
    data: {
      lessonId: created.id,
      passMark: lesson.quiz.passMark,
      maxAttempts: lesson.quiz.maxAttempts,
      shuffleQuestions: lesson.quiz.shuffleQuestions,
      requiredForCertificate: lesson.quiz.requiredForCertificate,
    },
    select: { id: true },
  });

  for (const [index, question] of lesson.quiz.questions.entries()) {
    const options = question.options.map((text) => ({ id: nanoid(12), text }));
    const correct = options[question.correctIndex];
    if (!correct) {
      throw new Error("correctIndex was accepted out of range.");
    }
    await tx.question.create({
      data: {
        quizId: quiz.id,
        text: question.text,
        options,
        correctOptionId: correct.id,
        explanation: question.explanation || null,
        position: index,
      },
    });
  }
}

function requiredPdfKey(pdfKeys: Map<string, string>, name: string): string {
  const key = pdfKeys.get(name);
  if (!key) {
    throw new Error(`PDF ${name} was not stored.`);
  }
  return key;
}

async function storeNamedFile(
  kind: "cover" | "pdf",
  name: string,
  files: ImportFile[],
  uploaded: string[],
): Promise<string> {
  const file = files.find((item) => (item.name.split(/[/\\]/).pop()?.trim() ?? "") === name);
  if (!file) {
    throw new Error(`Referenced file ${name} was missing at save time.`);
  }
  const decision = validateUpload(kind, file.bytes);
  if (!decision.ok) {
    throw new Error(decision.error);
  }
  const key = `${uploadFolder(kind)}/${nanoid()}.${decision.extension}`;
  await putObject(key, Buffer.from(file.bytes), decision.contentType);
  uploaded.push(key);
  return key;
}

async function uniqueSlug(tx: Prisma.TransactionClient, title: string): Promise<string> {
  const base = slugify(title, "course");
  let slug = base;
  let suffix = 2;
  while (await tx.course.findUnique({ where: { slug }, select: { id: true } })) {
    slug = `${base.slice(0, 70)}-${suffix}`;
    suffix += 1;
    if (suffix > 100) {
      throw new Error("Could not choose a unique address for this course.");
    }
  }
  return slug;
}
