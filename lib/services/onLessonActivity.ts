import { Prisma } from "@prisma/client";
import { storeCertificatePdf } from "@/lib/certificates/store";
import { db } from "@/lib/db";
import {
  evaluateCertificate,
  generateCertificateCode,
  quizzesBlockingCertificate,
} from "@/lib/domain/certificate";
import { calculateProgress, progressLessons, type ProgressAttempt, type ProgressRow } from "@/lib/domain/progress";
import { sendEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { getSetting } from "@/lib/settings";

export type LessonActivityResult = {
  progressPercent: number;
  certificateJustIssued: boolean;
  missingQuizzes: { lessonId: string; title: string }[];
  certificateCode: string | null;
};

const empty: LessonActivityResult = {
  progressPercent: 0,
  certificateJustIssued: false,
  missingQuizzes: [],
  certificateCode: null,
};

/**
 * Recalculates progress after a lesson completion or quiz submission.
 * Issues at most one certificate, then stores the PDF and sends the email.
 */
export async function onLessonActivity(enrollmentId: string): Promise<LessonActivityResult> {
  const enrollment = await db.enrollment.findUnique({
    where: { id: enrollmentId },
    select: {
      id: true,
      status: true,
      user: { select: { name: true, email: true } },
      course: {
        select: {
          title: true,
          slug: true,
          certificateEnabled: true,
          modules: {
            orderBy: { position: "asc" },
            select: {
              isDraft: true,
              pendingRemoval: true,
              lessons: {
                orderBy: { position: "asc" },
                select: {
                  id: true,
                  title: true,
                  type: true,
                  isDraft: true,
                  pendingRemoval: true,
                  quiz: { select: { requiredForCertificate: true } },
                },
              },
            },
          },
        },
      },
      lessonProgress: { select: { lessonId: true, status: true } },
      quizAttempts: {
        where: { submittedAt: { not: null } },
        select: { passed: true, quiz: { select: { lessonId: true } } },
      },
      certificate: { select: { code: true, issuedAt: true, revokedAt: true } },
    },
  });
  if (!enrollment) {
    return empty;
  }

  const lessons = progressLessons(enrollment.course.modules);
  const rows: ProgressRow[] = enrollment.lessonProgress.map((row) => ({
    lessonId: row.lessonId,
    status: row.status,
  }));
  const attempts: ProgressAttempt[] = enrollment.quizAttempts.map((attempt) => ({
    lessonId: attempt.quiz.lessonId,
    passed: attempt.passed,
    submitted: true,
  }));
  const progressPercent = calculateProgress(lessons, rows, attempts);

  if (enrollment.status === "COMPLETED") {
    await db.enrollment.update({ where: { id: enrollment.id }, data: { progressPercent } });
    return {
      progressPercent,
      certificateJustIssued: false,
      missingQuizzes: [],
      certificateCode: enrollment.certificate?.code ?? null,
    };
  }

  const thresholdPercent = await getSetting("certificateThresholdPercent");
  const decision = evaluateCertificate({
    certificateEnabled: enrollment.course.certificateEnabled,
    progressPercent,
    thresholdPercent,
    requiredQuizzes: lessons
      .filter((lesson) => lesson.type === "QUIZ" && lesson.requiredForCertificate)
      .map((lesson) => ({ lessonId: lesson.id, title: lesson.title })),
    attempts,
  });

  if (!decision.eligible) {
    await db.enrollment.update({ where: { id: enrollment.id }, data: { progressPercent } });
    return {
      progressPercent,
      certificateJustIssued: false,
      missingQuizzes: quizzesBlockingCertificate(decision),
      certificateCode: null,
    };
  }

  const issuedAt = new Date();
  let createdCode: string | null = null;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = generateCertificateCode();
    try {
      await db.$transaction(async (tx) => {
        await tx.certificate.create({
          data: {
            code,
            enrollmentId: enrollment.id,
            studentName: enrollment.user.name,
            courseTitle: enrollment.course.title,
            issuedAt,
          },
        });
        await tx.enrollment.update({
          where: { id: enrollment.id },
          data: { status: "COMPLETED", completedAt: issuedAt, progressPercent },
        });
      });
      createdCode = code;
      break;
    } catch (error) {
      if (!isUnique(error)) {
        throw error;
      }
      if (uniqueTarget(error).includes("enrollmentId")) {
        const existing = await db.certificate.findUnique({
          where: { enrollmentId: enrollment.id },
          select: { code: true, issuedAt: true },
        });
        const fresh = existing != null && Date.now() - existing.issuedAt.getTime() < 20_000;
        return {
          progressPercent,
          certificateJustIssued: fresh,
          missingQuizzes: [],
          certificateCode: existing?.code ?? null,
        };
      }
    }
  }

  if (!createdCode) {
    throw new Error("A certificate code could not be created.");
  }

  await storeCertificatePdf(createdCode);
  try {
    await sendEmail({
      to: enrollment.user.email,
      template: "certificateIssued",
      data: {
        name: enrollment.user.name,
        courseTitle: enrollment.course.title,
        url: `${env.APP_URL}/certificates`,
      },
    });
  } catch (error) {
    console.error("Certificate email was not sent.", error);
  }

  return {
    progressPercent,
    certificateJustIssued: true,
    missingQuizzes: [],
    certificateCode: createdCode,
  };
}

function isUnique(error: unknown): error is Prisma.PrismaClientKnownRequestError {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

function uniqueTarget(error: Prisma.PrismaClientKnownRequestError): string {
  return String(error.meta?.target ?? "");
}
