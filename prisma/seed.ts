import { hash } from "bcryptjs";
import { PrismaClient, type Prisma } from "@prisma/client";
import { settingDefaults } from "../lib/settings-data";

const db = new PrismaClient();

const PASSWORD = "ChangeMe123!";

const CATEGORY = {
  culture: "seed_cat_culture",
  history: "seed_cat_history",
  language: "seed_cat_language",
} as const;

const COURSE_ID = "seed_course_welcome";
const MODULE_START = "seed_mod_start";
const MODULE_CHECK = "seed_mod_check";

const LESSON = {
  video: "seed_lesson_video",
  reading: "seed_lesson_reading",
  pdf: "seed_lesson_pdf",
  ideas: "seed_lesson_ideas",
  recap: "seed_lesson_recap",
  quiz: "seed_lesson_quiz",
} as const;

const QUIZ_ID = "seed_quiz_check";

type SeedOption = { id: string; text: string };

type SeedQuestion = {
  id: string;
  position: number;
  text: string;
  options: SeedOption[];
  correctOptionId: string;
  explanation: string;
};

const questions: SeedQuestion[] = [
  {
    id: "seed_q1",
    position: 0,
    text: "What does a student earn after completing enough of a course and passing the required quizzes?",
    options: [
      { id: "q1a", text: "A certificate" },
      { id: "q1b", text: "A cash payment" },
      { id: "q1c", text: "A teacher account" },
      { id: "q1d", text: "A printed textbook" },
    ],
    correctOptionId: "q1a",
    explanation: "SmartLMS issues one PDF certificate for the course.",
  },
  {
    id: "seed_q2",
    position: 1,
    text: "What is the default quiz pass mark?",
    options: [
      { id: "q2a", text: "50%" },
      { id: "q2b", text: "70%" },
      { id: "q2c", text: "90%" },
      { id: "q2d", text: "100%" },
    ],
    correctOptionId: "q2b",
    explanation: "A quiz is passed when the score is at least the pass mark. The default is 70%.",
  },
  {
    id: "seed_q3",
    position: 2,
    text: "Who can publish a course so students can enroll?",
    options: [
      { id: "q3a", text: "Any visitor" },
      { id: "q3b", text: "The teacher, as soon as they finish writing" },
      { id: "q3c", text: "An administrator" },
      { id: "q3d", text: "The first student who enrolls" },
    ],
    correctOptionId: "q3c",
    explanation: "Teachers submit courses. Only an administrator publishes them.",
  },
  {
    id: "seed_q4",
    position: 3,
    text: "How much of a course must be completed before a certificate can be issued?",
    options: [
      { id: "q4a", text: "50%" },
      { id: "q4b", text: "75%" },
      { id: "q4c", text: "90%" },
      { id: "q4d", text: "100%" },
    ],
    correctOptionId: "q4b",
    explanation: "The certificate threshold is 75%, and every required quiz must be passed.",
  },
  {
    id: "seed_q5",
    position: 4,
    text: "How does a teacher get an account?",
    options: [
      { id: "q5a", text: "Open signup on the home page" },
      { id: "q5b", text: "An administrator invitation" },
      { id: "q5c", text: "Enrolling in a course" },
      { id: "q5d", text: "Paying a subscription" },
    ],
    correctOptionId: "q5b",
    explanation: "Teacher accounts are created only when an administrator sends an invitation.",
  },
];

async function main() {
  console.warn(
    "WARNING: Seed accounts use the password ChangeMe123!. Change the admin password before any shared use.",
  );

  const passwordHash = await hash(PASSWORD, 12);

  const admin = await db.user.upsert({
    where: { email: "admin@smartlms.local" },
    create: {
      email: "admin@smartlms.local",
      name: "SmartLMS Admin",
      passwordHash,
      role: "ADMIN",
      emailVerified: new Date(),
    },
    update: {
      name: "SmartLMS Admin",
      passwordHash,
      role: "ADMIN",
      status: "ACTIVE",
    },
  });

  const teacher = await db.user.upsert({
    where: { email: "teacher@smartlms.local" },
    create: {
      email: "teacher@smartlms.local",
      name: "Sample Teacher",
      passwordHash,
      role: "TEACHER",
      bio: "Sample teacher account for local development.",
      emailVerified: new Date(),
    },
    update: {
      name: "Sample Teacher",
      passwordHash,
      role: "TEACHER",
      status: "ACTIVE",
      bio: "Sample teacher account for local development.",
    },
  });

  await db.user.upsert({
    where: { email: "student@smartlms.local" },
    create: {
      email: "student@smartlms.local",
      name: "Sample Student",
      passwordHash,
      role: "STUDENT",
      emailVerified: new Date(),
    },
    update: {
      name: "Sample Student",
      passwordHash,
      role: "STUDENT",
      status: "ACTIVE",
    },
  });

  const categories = [
    {
      id: CATEGORY.culture,
      slug: "culture",
      name: "Culture",
      description: "Traditions, arts, and everyday practice.",
      position: 0,
    },
    {
      id: CATEGORY.history,
      slug: "history",
      name: "History",
      description: "People, places, and events.",
      position: 1,
    },
    {
      id: CATEGORY.language,
      slug: "language",
      name: "Language",
      description: "Reading and language study.",
      position: 2,
    },
  ];

  for (const category of categories) {
    await db.category.upsert({
      where: { slug: category.slug },
      create: category,
      update: {
        name: category.name,
        description: category.description,
        position: category.position,
      },
    });
  }

  const summary = "A short sample course that shows how lessons, a handout, and a quiz fit together.";

  await db.course.upsert({
    where: { slug: "welcome-to-smartlms" },
    create: {
      id: COURSE_ID,
      categoryId: CATEGORY.culture,
      ownerId: teacher.id,
      title: "Welcome to SmartLMS",
      slug: "welcome-to-smartlms",
      summary,
      description:
        "<p>This sample course is here so you can click through the learning loop on a local database.</p>",
      learningOutcomes: [
        "See how a course is organized",
        "Pass a short multiple-choice quiz",
      ],
      status: "PUBLISHED",
      priceCents: 0,
      certificateEnabled: true,
      publishedAt: new Date(),
    },
    update: {
      categoryId: CATEGORY.culture,
      ownerId: teacher.id,
      title: "Welcome to SmartLMS",
      summary,
      description:
        "<p>This sample course is here so you can click through the learning loop on a local database.</p>",
      learningOutcomes: [
        "See how a course is organized",
        "Pass a short multiple-choice quiz",
      ],
      status: "PUBLISHED",
      priceCents: 0,
      certificateEnabled: true,
    },
  });

  await db.module.upsert({
    where: { id: MODULE_START },
    create: { id: MODULE_START, courseId: COURSE_ID, title: "Getting started", position: 0 },
    update: { courseId: COURSE_ID, title: "Getting started", position: 0 },
  });

  await db.module.upsert({
    where: { id: MODULE_CHECK },
    create: { id: MODULE_CHECK, courseId: COURSE_ID, title: "Check your understanding", position: 1 },
    update: { courseId: COURSE_ID, title: "Check your understanding", position: 1 },
  });

  await db.lesson.upsert({
    where: { id: LESSON.video },
    create: {
      id: LESSON.video,
      moduleId: MODULE_START,
      title: "Welcome video",
      type: "VIDEO",
      position: 0,
      videoUrl: "https://www.youtube.com/watch?v=M7lc1UVf-VE",
      videoProvider: "YOUTUBE",
      estimatedMinutes: 5,
    },
    update: {
      moduleId: MODULE_START,
      title: "Welcome video",
      type: "VIDEO",
      position: 0,
      videoUrl: "https://www.youtube.com/watch?v=M7lc1UVf-VE",
      videoProvider: "YOUTUBE",
      estimatedMinutes: 5,
    },
  });

  await db.lesson.upsert({
    where: { id: LESSON.reading },
    create: {
      id: LESSON.reading,
      moduleId: MODULE_START,
      title: "How a course works",
      type: "READING",
      position: 1,
      estimatedMinutes: 4,
      bodyHtml:
        "<p>A course is a set of modules. Each module holds lessons: video, reading, a PDF, or a quiz.</p><p>You can open lessons in any order. A certificate is issued at 75% completion when every required quiz is passed.</p>",
    },
    update: {
      moduleId: MODULE_START,
      title: "How a course works",
      type: "READING",
      position: 1,
      estimatedMinutes: 4,
      bodyHtml:
        "<p>A course is a set of modules. Each module holds lessons: video, reading, a PDF, or a quiz.</p><p>You can open lessons in any order. A certificate is issued at 75% completion when every required quiz is passed.</p>",
    },
  });

  await db.lesson.upsert({
    where: { id: LESSON.pdf },
    create: {
      id: LESSON.pdf,
      moduleId: MODULE_START,
      title: "Sample handout (placeholder)",
      type: "PDF",
      position: 2,
      estimatedMinutes: 2,
      pdfKey: "placeholders/sample-handout.pdf",
      pdfDownloadable: true,
    },
    update: {
      moduleId: MODULE_START,
      title: "Sample handout (placeholder)",
      type: "PDF",
      position: 2,
      estimatedMinutes: 2,
      pdfKey: "placeholders/sample-handout.pdf",
      pdfDownloadable: true,
    },
  });

  await db.lesson.upsert({
    where: { id: LESSON.ideas },
    create: {
      id: LESSON.ideas,
      moduleId: MODULE_CHECK,
      title: "Who does what",
      type: "READING",
      position: 0,
      estimatedMinutes: 3,
      bodyHtml:
        "<p>Students register themselves. Teachers join only by an administrator invitation. Only an administrator can publish a course.</p><p>The default quiz pass mark is 70%.</p>",
    },
    update: {
      moduleId: MODULE_CHECK,
      title: "Who does what",
      type: "READING",
      position: 0,
      estimatedMinutes: 3,
      bodyHtml:
        "<p>Students register themselves. Teachers join only by an administrator invitation. Only an administrator can publish a course.</p><p>The default quiz pass mark is 70%.</p>",
    },
  });

  await db.lesson.upsert({
    where: { id: LESSON.recap },
    create: {
      id: LESSON.recap,
      moduleId: MODULE_CHECK,
      title: "Before the quiz",
      type: "READING",
      position: 1,
      estimatedMinutes: 2,
      bodyHtml:
        "<p>The next lesson is a required quiz. You need 70% to pass it. Passing required quizzes is part of earning a certificate.</p>",
    },
    update: {
      moduleId: MODULE_CHECK,
      title: "Before the quiz",
      type: "READING",
      position: 1,
      estimatedMinutes: 2,
      bodyHtml:
        "<p>The next lesson is a required quiz. You need 70% to pass it. Passing required quizzes is part of earning a certificate.</p>",
    },
  });

  await db.lesson.upsert({
    where: { id: LESSON.quiz },
    create: {
      id: LESSON.quiz,
      moduleId: MODULE_CHECK,
      title: "Check your understanding",
      type: "QUIZ",
      position: 2,
      estimatedMinutes: 5,
    },
    update: {
      moduleId: MODULE_CHECK,
      title: "Check your understanding",
      type: "QUIZ",
      position: 2,
      estimatedMinutes: 5,
    },
  });

  await db.quiz.upsert({
    where: { lessonId: LESSON.quiz },
    create: {
      id: QUIZ_ID,
      lessonId: LESSON.quiz,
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
  });

  for (const question of questions) {
    await db.question.upsert({
      where: { id: question.id },
      create: {
        id: question.id,
        quizId: QUIZ_ID,
        text: question.text,
        options: question.options as Prisma.InputJsonValue,
        correctOptionId: question.correctOptionId,
        explanation: question.explanation,
        position: question.position,
      },
      update: {
        quizId: QUIZ_ID,
        text: question.text,
        options: question.options as Prisma.InputJsonValue,
        correctOptionId: question.correctOptionId,
        explanation: question.explanation,
        position: question.position,
      },
    });
  }

  for (const [key, value] of Object.entries(settingDefaults)) {
    await db.setting.upsert({
      where: { key },
      create: { key, value: value as Prisma.InputJsonValue },
      update: { value: value as Prisma.InputJsonValue },
    });
  }

  const [users, categoriesCount, lessons, questionCount] = await Promise.all([
    db.user.count(),
    db.category.count(),
    db.lesson.count({ where: { module: { courseId: COURSE_ID } } }),
    db.question.count({ where: { quizId: QUIZ_ID } }),
  ]);

  console.log(
    `Seed complete. Users: ${users}. Categories: ${categoriesCount}. Sample lessons: ${lessons}. Quiz questions: ${questionCount}. Admin id: ${admin.id}.`,
  );
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
