/**
 * Upserts the published Hindu Heritage demo course (videos + readings + quiz).
 * Safe to run on local or production after migrate/admin seed.
 *
 * Usage: npm run db:seed:demo
 */
import { hash } from "bcryptjs";
import { PrismaClient, type Prisma } from "@prisma/client";
import {
  DEMO_CATEGORIES,
  DEMO_COURSE,
  DEMO_IDS,
  DEMO_PASSWORD,
  DEMO_QUESTIONS,
} from "./demo-course-data";

const db = new PrismaClient();

export async function upsertDemoCourse(client: PrismaClient = db): Promise<void> {
  const db = client;
  const passwordHash = await hash(DEMO_PASSWORD, 12);

  const teacher = await db.user.upsert({
    where: { email: DEMO_COURSE.teacher.email },
    create: {
      email: DEMO_COURSE.teacher.email,
      name: DEMO_COURSE.teacher.name,
      passwordHash,
      role: "TEACHER",
      bio: DEMO_COURSE.teacher.bio,
      emailVerified: new Date(),
    },
    update: {
      name: DEMO_COURSE.teacher.name,
      bio: DEMO_COURSE.teacher.bio,
      role: "TEACHER",
      status: "ACTIVE",
    },
  });

  for (const category of DEMO_CATEGORIES) {
    await db.category.upsert({
      where: { slug: category.slug },
      create: {
        id: category.id,
        slug: category.slug,
        name: category.name,
        description: category.description,
        position: category.position,
      },
      update: {
        name: category.name,
        description: category.description,
        position: category.position,
      },
    });
  }

  const cultureCategory = await db.category.findUniqueOrThrow({
    where: { slug: "culture" },
    select: { id: true },
  });

  await db.course.upsert({
    where: { slug: DEMO_COURSE.slug },
    create: {
      id: DEMO_IDS.course,
      categoryId: cultureCategory.id,
      ownerId: teacher.id,
      title: DEMO_COURSE.title,
      slug: DEMO_COURSE.slug,
      summary: DEMO_COURSE.summary,
      description: DEMO_COURSE.description,
      learningOutcomes: [...DEMO_COURSE.learningOutcomes],
      status: "PUBLISHED",
      priceCents: 0,
      certificateEnabled: true,
      publishedAt: new Date(),
    },
    update: {
      categoryId: cultureCategory.id,
      ownerId: teacher.id,
      title: DEMO_COURSE.title,
      summary: DEMO_COURSE.summary,
      description: DEMO_COURSE.description,
      learningOutcomes: [...DEMO_COURSE.learningOutcomes],
      status: "PUBLISHED",
      priceCents: 0,
      certificateEnabled: true,
      publishedAt: new Date(),
    },
  });

  for (const courseModule of DEMO_COURSE.modules) {
    await db.module.upsert({
      where: { id: courseModule.id },
      create: {
        id: courseModule.id,
        courseId: DEMO_IDS.course,
        title: courseModule.title,
        position: courseModule.position,
      },
      update: {
        courseId: DEMO_IDS.course,
        title: courseModule.title,
        position: courseModule.position,
      },
    });

    for (const lesson of courseModule.lessons) {
      if (lesson.type === "VIDEO") {
        await db.lesson.upsert({
          where: { id: lesson.id },
          create: {
            id: lesson.id,
            moduleId: courseModule.id,
            title: lesson.title,
            type: "VIDEO",
            position: lesson.position,
            videoUrl: lesson.videoUrl,
            videoProvider: lesson.videoProvider,
            estimatedMinutes: lesson.estimatedMinutes,
          },
          update: {
            moduleId: courseModule.id,
            title: lesson.title,
            type: "VIDEO",
            position: lesson.position,
            videoUrl: lesson.videoUrl,
            videoProvider: lesson.videoProvider,
            estimatedMinutes: lesson.estimatedMinutes,
            bodyHtml: null,
            pdfKey: null,
          },
        });
      } else if (lesson.type === "READING") {
        await db.lesson.upsert({
          where: { id: lesson.id },
          create: {
            id: lesson.id,
            moduleId: courseModule.id,
            title: lesson.title,
            type: "READING",
            position: lesson.position,
            estimatedMinutes: lesson.estimatedMinutes,
            bodyHtml: lesson.bodyHtml,
          },
          update: {
            moduleId: courseModule.id,
            title: lesson.title,
            type: "READING",
            position: lesson.position,
            estimatedMinutes: lesson.estimatedMinutes,
            bodyHtml: lesson.bodyHtml,
            videoUrl: null,
            videoProvider: null,
            pdfKey: null,
          },
        });
      } else {
        await db.lesson.upsert({
          where: { id: lesson.id },
          create: {
            id: lesson.id,
            moduleId: courseModule.id,
            title: lesson.title,
            type: "QUIZ",
            position: lesson.position,
            estimatedMinutes: lesson.estimatedMinutes,
          },
          update: {
            moduleId: courseModule.id,
            title: lesson.title,
            type: "QUIZ",
            position: lesson.position,
            estimatedMinutes: lesson.estimatedMinutes,
            videoUrl: null,
            videoProvider: null,
            bodyHtml: null,
            pdfKey: null,
          },
        });
      }
    }
  }

  const quiz = await db.quiz.upsert({
    where: { lessonId: DEMO_IDS.lessonQuiz },
    create: {
      id: DEMO_IDS.quiz,
      lessonId: DEMO_IDS.lessonQuiz,
      passMark: 70,
      maxAttempts: null,
      shuffleQuestions: false,
      requiredForCertificate: true,
    },
    update: {
      passMark: 70,
      maxAttempts: null,
      shuffleQuestions: false,
      requiredForCertificate: true,
    },
    select: { id: true },
  });

  for (const question of DEMO_QUESTIONS) {
    await db.question.upsert({
      where: { id: question.id },
      create: {
        id: question.id,
        quizId: quiz.id,
        text: question.text,
        options: question.options as Prisma.InputJsonValue,
        correctOptionId: question.correctOptionId,
        explanation: question.explanation,
        position: question.position,
      },
      update: {
        quizId: quiz.id,
        text: question.text,
        options: question.options as Prisma.InputJsonValue,
        correctOptionId: question.correctOptionId,
        explanation: question.explanation,
        position: question.position,
      },
    });
  }

  await db.course.updateMany({
    where: { slug: "welcome-to-smartlms", status: "PUBLISHED" },
    data: { status: "UNPUBLISHED" },
  });

  const lessonCount = await db.lesson.count({ where: { module: { courseId: DEMO_IDS.course } } });
  console.log(
    `Demo course ready: /courses/${DEMO_COURSE.slug} (${lessonCount} lessons). Teacher: ${DEMO_COURSE.teacher.email}`,
  );
}

async function main() {
  await upsertDemoCourse(db);
}

const isDirectRun = process.argv[1]?.replace(/\\/g, "/").includes("seed-demo-course");

if (isDirectRun) {
  main()
    .catch((error: unknown) => {
      console.error(error);
      process.exitCode = 1;
    })
    .finally(async () => {
      await db.$disconnect();
    });
}
