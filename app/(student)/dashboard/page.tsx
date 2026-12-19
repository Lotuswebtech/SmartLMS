import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { ResendVerification } from "@/components/auth/resend-verification";
import { RelativeTime } from "@/components/relative-time";
import { LeaveCourseMenu } from "@/components/student/leave-course-menu";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { requireUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { continueLessonId } from "@/lib/domain/catalog";
import { evaluateCertificate, quizzesBlockingCertificate } from "@/lib/domain/certificate";
import { calculateProgress, isLessonComplete, progressLessons } from "@/lib/domain/progress";
import { getSettings } from "@/lib/settings";
import { publicFilePath } from "@/lib/storage/paths";

export default function DashboardPage() {
  return (
    <Suspense fallback={<p className="px-4 py-16">Loading your account…</p>}>
      <DashboardBody />
    </Suspense>
  );
}

async function DashboardBody() {
  const user = await requireUser("/dashboard");
  const student = user.role === "STUDENT";
  const enrollments = student ? await loadEnrollments(user.id) : [];
  const activity = student ? await loadActivity(user.id) : [];
  const settings = student ? await getSettings() : null;
  const cards = enrollments.map((enrollment) => toCard(enrollment, settings?.certificateThresholdPercent ?? 75));
  const current = cards.filter((card) => card.status !== "COMPLETED");
  const completed = cards.filter((card) => card.status === "COMPLETED");

  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
      <p>You are signed in as {user.name}.</p>
      {user.role === "TEACHER" || user.role === "ADMIN" ? (
        <Button asChild className="w-fit">
          <Link href="/teach/courses">Your courses</Link>
        </Button>
      ) : null}
      {user.role === "ADMIN" ? (
        <Button variant="outline" asChild className="w-fit">
          <Link href="/admin">Administration</Link>
        </Button>
      ) : null}
      {student ? (
        <Button variant="outline" asChild className="w-fit">
          <Link href="/certificates">My certificates</Link>
        </Button>
      ) : null}
      {!user.emailVerified ? (
        <div className="flex flex-col gap-3 rounded-lg border p-4">
          <p>Verify your email before you enroll in a course.</p>
          <ResendVerification />
        </div>
      ) : null}
      {student && cards.length === 0 ? (
        <div className="flex flex-col gap-3 rounded-lg border p-6">
          <p>You haven&apos;t enrolled in a course yet</p>
          <Button asChild className="w-fit">
            <Link href="/courses">Browse courses</Link>
          </Button>
        </div>
      ) : null}
      {current.length > 0 ? (
        <div className="flex flex-col gap-4">
          <h2 className="text-xl font-semibold">My courses</h2>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {current.map((card) => (
              <CourseCard key={card.enrollmentId} card={card} />
            ))}
          </ul>
        </div>
      ) : null}
      {completed.length > 0 ? (
        <div className="flex flex-col gap-4">
          <h2 className="text-xl font-semibold">Completed</h2>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {completed.map((card) => (
              <CourseCard key={card.enrollmentId} card={card} />
            ))}
          </ul>
        </div>
      ) : null}
      {student && activity.length > 0 ? (
        <div className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold">Recent activity</h2>
          <ul className="flex flex-col gap-2">
            {activity.map((item) => (
              <li key={item.id} className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <span>{item.label}</span>
                <RelativeTime iso={item.at} />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

type Card = {
  enrollmentId: string;
  courseId: string;
  title: string;
  slug: string;
  coverImageKey: string | null;
  status: "ACTIVE" | "COMPLETED";
  progress: number;
  continueHref: string;
  certificateHref: string | null;
  revoked: boolean;
  nudges: { lessonId: string; title: string }[];
};

function CourseCard({ card }: { card: Card }) {
  return (
    <li className="flex flex-col overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
      <div className="relative aspect-video bg-muted">
        {card.coverImageKey ? (
          <Image src={publicFilePath(card.coverImageKey)} alt="" fill sizes="(min-width: 640px) 50vw, 100vw" className="object-cover" />
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base font-medium">{card.title}</h3>
          <LeaveCourseMenu courseId={card.courseId} title={card.title} />
        </div>
        <Progress value={card.progress} aria-label={`${card.title} progress`} />
        <p className="text-sm text-muted-foreground">{card.progress}%</p>
        {card.status === "COMPLETED" ? (
          <div className="flex flex-wrap gap-2">
            {card.revoked ? (
              <p className="text-sm">This certificate has been revoked</p>
            ) : card.certificateHref ? (
              <Button asChild>
                <a href={card.certificateHref}>Download certificate</a>
              </Button>
            ) : (
              <Button type="button" disabled title="Your certificate file is not ready yet.">
                Download certificate
              </Button>
            )}
            {card.progress < 100 ? (
              <Button variant="outline" asChild>
                <Link href={card.continueHref}>Keep learning</Link>
              </Button>
            ) : null}
          </div>
        ) : (
          <Button asChild className="w-fit">
            <Link href={card.continueHref}>Continue</Link>
          </Button>
        )}
        {card.nudges.map((quiz) => (
          <p key={quiz.lessonId} className="text-sm">
            <Link className="underline" href={`/learn/${card.slug}/${quiz.lessonId}`}>
              Pass {quiz.title} to get your certificate
            </Link>
          </p>
        ))}
      </div>
    </li>
  );
}

async function loadEnrollments(userId: string) {
  return db.enrollment.findMany({
    where: { userId, leftAt: null },
    orderBy: { enrolledAt: "desc" },
    select: {
      id: true,
      status: true,
      lastLessonId: true,
      course: {
        select: {
          id: true,
          title: true,
          slug: true,
          coverImageKey: true,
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
      certificate: { select: { code: true, revokedAt: true } },
    },
  });
}

function toCard(enrollment: Awaited<ReturnType<typeof loadEnrollments>>[number], thresholdPercent: number): Card {
  const lessons = progressLessons(enrollment.course.modules);
  const attempts = enrollment.quizAttempts.map((attempt) => ({
    lessonId: attempt.quiz.lessonId,
    passed: attempt.passed,
    submitted: true,
  }));
  const rowByLesson = new Map(enrollment.lessonProgress.map((row) => [row.lessonId, row]));
  const outline = lessons.map((lesson) => ({
    id: lesson.id,
    completed: isLessonComplete(lesson, rowByLesson.get(lesson.id), attempts),
  }));
  const progress = calculateProgress(lessons, enrollment.lessonProgress, attempts);
  const decision = evaluateCertificate({
    certificateEnabled: enrollment.course.certificateEnabled,
    progressPercent: progress,
    thresholdPercent,
    requiredQuizzes: lessons
      .filter((lesson) => lesson.type === "QUIZ" && lesson.requiredForCertificate)
      .map((lesson) => ({ lessonId: lesson.id, title: lesson.title })),
    attempts,
  });
  const target = continueLessonId(outline, enrollment.lastLessonId);
  const certificate = enrollment.certificate;
  return {
    enrollmentId: enrollment.id,
    courseId: enrollment.course.id,
    title: enrollment.course.title,
    slug: enrollment.course.slug,
    coverImageKey: enrollment.course.coverImageKey,
    status: enrollment.status,
    progress,
    continueHref: target ? `/learn/${enrollment.course.slug}/${target}` : `/courses/${enrollment.course.slug}`,
    certificateHref: certificate && !certificate.revokedAt ? `/api/certificates/${certificate.code}/pdf` : null,
    revoked: certificate?.revokedAt != null,
    nudges: enrollment.status === "COMPLETED" ? [] : quizzesBlockingCertificate(decision),
  };
}

async function loadActivity(userId: string) {
  const where = { enrollment: { userId, leftAt: null } };
  const [lessons, quizzes] = await Promise.all([
    db.lessonProgress.findMany({
      where: { ...where, status: "COMPLETED", completedAt: { not: null } },
      orderBy: { completedAt: "desc" },
      take: 5,
      select: {
        id: true,
        completedAt: true,
        lesson: { select: { title: true } },
        enrollment: { select: { course: { select: { title: true } } } },
      },
    }),
    db.quizAttempt.findMany({
      where: { ...where, submittedAt: { not: null } },
      orderBy: { submittedAt: "desc" },
      take: 5,
      select: {
        id: true,
        submittedAt: true,
        quiz: { select: { lesson: { select: { title: true } } } },
        enrollment: { select: { course: { select: { title: true } } } },
      },
    }),
  ]);
  return [
    ...lessons.flatMap((row) =>
      row.completedAt
        ? [{ id: `lesson-${row.id}`, at: row.completedAt.toISOString(), label: `Completed “${row.lesson.title}” in ${row.enrollment.course.title}` }]
        : [],
    ),
    ...quizzes.flatMap((row) =>
      row.submittedAt
        ? [{ id: `quiz-${row.id}`, at: row.submittedAt.toISOString(), label: `Submitted “${row.quiz.lesson.title}” in ${row.enrollment.course.title}` }]
        : [],
    ),
  ]
    .sort((a, b) => (a.at < b.at ? 1 : -1))
    .slice(0, 5);
}
