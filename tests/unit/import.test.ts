import { readFileSync } from "node:fs";
import { loadEnvConfig } from "@next/env";
import { expect, test } from "vitest";
import { inspectCourseImport, type ImportFile } from "@/lib/validation/import";

loadEnvConfig(process.cwd());

const sample = JSON.parse(readFileSync("docs/sample-course.json", "utf8")) as {
  course: { title: string; category: string };
  modules: Array<{ title: string; lessons: Array<{ title: string; type: string }> }>;
};

const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]);

function sampleFiles(): ImportFile[] {
  return [
    { name: "intro-music-cover.jpg", bytes: jpeg },
    { name: "notation.pdf", bytes: pdf },
  ];
}

test("the sample file is valid and keeps lesson order", () => {
  const result = inspectCourseImport(sample, { categorySlugs: ["culture"], files: sampleFiles() });
  expect(result.ok).toBe(true);
  if (!result.ok) return;
  expect(result.preview).toMatchObject({
    title: "Introduction to Indian Classical Music",
    category: "culture",
    moduleCount: 1,
    lessonCount: 4,
    questionCount: 1,
  });
  expect(result.plan.modules[0]?.lessons.map((lesson) => lesson.type)).toEqual(["VIDEO", "READING", "PDF", "QUIZ"]);
  const quiz = result.plan.modules[0]?.lessons[3];
  expect(quiz?.type).toBe("QUIZ");
  if (quiz?.type === "QUIZ") {
    expect(quiz.quiz.questions[0]?.correctIndex).toBe(1);
  }
});

test("one bad lesson reports its path and produces no plan", () => {
  const broken = structuredClone(sample) as typeof sample & {
    modules: Array<{ lessons: Array<{ videoUrl?: string }> }>;
  };
  broken.modules[0].lessons[0].videoUrl = "";
  const result = inspectCourseImport(broken, { categorySlugs: ["culture"], files: sampleFiles() });
  expect(result.ok).toBe(false);
  if (result.ok) return;
  expect(result.errors).toEqual([
    expect.objectContaining({
      path: "modules[0].lessons[0].videoUrl",
      message: "Module 1, Lesson 1: Video URL missing.",
    }),
  ]);
});

test("a broken file lists every error", () => {
  const broken = structuredClone(sample) as {
    course: { category: string; coverImage?: string };
    modules: Array<{ lessons: Array<{ videoUrl?: string; pdfFile?: string; quiz?: { questions: Array<{ correctIndex: number }> } }> }>;
  };
  broken.course.category = "music";
  broken.course.coverImage = "missing-cover.jpg";
  broken.modules[0].lessons[0].videoUrl = "not-a-video";
  broken.modules[0].lessons[2].pdfFile = "missing.pdf";
  const question = broken.modules[0].lessons[3].quiz?.questions[0];
  if (question) question.correctIndex = 9;

  const result = inspectCourseImport(broken, { categorySlugs: ["culture"], files: sampleFiles() });
  expect(result.ok).toBe(false);
  if (result.ok) return;
  expect(result.errors.map((error) => error.path)).toEqual(
    expect.arrayContaining([
      "modules[0].lessons[0].videoUrl",
      "modules[0].lessons[3].quiz.questions[0].correctIndex",
      "course.coverImage",
      "modules[0].lessons[2].pdfFile",
      "course.category",
    ]),
  );
  expect(result.errors.find((error) => error.path === "course.coverImage")?.message).toBe(
    "coverImage 'missing-cover.jpg' was not uploaded.",
  );
});

test("the sample imports as a draft and a broken file saves nothing", async () => {
  const { db } = await import("@/lib/db");
  const { importCourse } = await import("@/lib/import/course");
  const { deleteObject, getObject } = await import("@/lib/storage");

  const teacher = await db.user.findUniqueOrThrow({
    where: { email: "teacher@smartlms.local" },
    select: { id: true },
  });
  const admin = await db.user.findUniqueOrThrow({
    where: { email: "admin@smartlms.local" },
    select: { id: true },
  });

  const brokenTitle = `Broken import ${Date.now()}`;
  const broken = structuredClone(sample) as { course: { title: string }; modules: Array<{ lessons: Array<{ videoUrl?: string }> }> };
  broken.course.title = brokenTitle;
  broken.modules[0].lessons[0].videoUrl = "";
  const rejected = await importCourse({
    actorId: admin.id,
    ownerId: teacher.id,
    fileName: "broken.json",
    document: broken,
    files: sampleFiles(),
  });
  expect(rejected.ok).toBe(false);
  if (!rejected.ok) {
    expect(rejected.errors.some((error) => error.path === "modules[0].lessons[0].videoUrl")).toBe(true);
  }
  expect(await db.course.count({ where: { title: brokenTitle } })).toBe(0);

  const imported = await importCourse({
    actorId: admin.id,
    ownerId: teacher.id,
    fileName: "sample-course.json",
    document: sample,
    files: sampleFiles(),
  });
  expect(imported.ok).toBe(true);
  if (!imported.ok) return;

  try {
    const course = await db.course.findUniqueOrThrow({
      where: { id: imported.courseId },
      select: {
        status: true,
        priceCents: true,
        certificateEnabled: true,
        summary: true,
        coverImageKey: true,
        owner: { select: { email: true } },
        modules: {
          orderBy: { position: "asc" },
          select: {
            position: true,
            title: true,
            lessons: {
              orderBy: { position: "asc" },
              select: {
                position: true,
                title: true,
                type: true,
                videoProvider: true,
                pdfKey: true,
                quiz: {
                  select: {
                    passMark: true,
                    maxAttempts: true,
                    requiredForCertificate: true,
                    questions: {
                      orderBy: { position: "asc" },
                      select: { text: true, correctOptionId: true, options: true },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    expect(course.status).toBe("DRAFT");
    expect(course.priceCents).toBe(0);
    expect(course.certificateEnabled).toBe(true);
    expect(course.owner.email).toBe("teacher@smartlms.local");
    expect(course.modules.map((courseModule) => courseModule.title)).toEqual(sample.modules.map((courseModule) => courseModule.title));
    const lessons = course.modules[0]?.lessons ?? [];
    expect(lessons.map((lesson) => lesson.title)).toEqual(sample.modules[0]?.lessons.map((lesson) => lesson.title));
    expect(lessons.map((lesson) => lesson.position)).toEqual([0, 1, 2, 3]);
    expect(lessons[0]?.videoProvider).toBe("YOUTUBE");
    expect(lessons[3]?.quiz?.passMark).toBe(70);
    expect(lessons[3]?.quiz?.maxAttempts).toBeNull();
    expect(lessons[3]?.quiz?.requiredForCertificate).toBe(true);
    const question = lessons[3]?.quiz?.questions[0];
    const options = question?.options as Array<{ id: string; text: string }>;
    expect(options.map((option) => option.text)).toEqual(["A rhythm cycle", "A melodic framework"]);
    expect(options.findIndex((option) => option.id === question?.correctOptionId)).toBe(1);

    expect(course.coverImageKey).toBeTruthy();
    expect(await getObject(course.coverImageKey!)).not.toBeNull();
    expect(lessons[2]?.pdfKey).toBeTruthy();
    expect(await getObject(lessons[2]!.pdfKey!)).not.toBeNull();

    const audit = await db.auditEvent.findFirst({
      where: { objectId: courseIdOf(imported), action: "course.imported" },
      select: { metadata: true },
    });
    expect(audit?.metadata).toMatchObject({
      fileName: "sample-course.json",
      moduleCount: 1,
      lessonCount: 4,
      questionCount: 1,
    });
  } finally {
    const saved = await db.course.findUnique({
      where: { id: imported.courseId },
      select: {
        coverImageKey: true,
        modules: { select: { lessons: { select: { pdfKey: true } } } },
      },
    });
    await db.auditEvent.deleteMany({ where: { objectId: imported.courseId } });
    await db.course.delete({ where: { id: imported.courseId } });
    const keys = [
      saved?.coverImageKey,
      ...(saved?.modules.flatMap((courseModule) => courseModule.lessons.map((lesson) => lesson.pdfKey)) ?? []),
    ].filter((key): key is string => Boolean(key));
    await Promise.all(keys.map((key) => deleteObject(key)));
  }
}, 30_000);

function courseIdOf(result: { ok: true; courseId: string }): string {
  return result.courseId;
}
