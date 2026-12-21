import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { BookOpen, FileText, Film, ListChecks, type LucideIcon } from "lucide-react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { certificateNote, continueLessonId, enrollmentIsCurrent, formatEstimatedTime, visibleLessonIds } from "@/lib/domain/catalog";
import { lessonVisibleToStudents } from "@/lib/domain/publishing";
import { env } from "@/lib/env";
import { sanitizeRichText } from "@/lib/sanitize";
import { getSetting } from "@/lib/settings";
import { publicFilePath } from "@/lib/storage/paths";

export const instant = false;

const lessonIcons: Record<"VIDEO" | "READING" | "PDF" | "QUIZ", LucideIcon> = {
  VIDEO: Film,
  READING: BookOpen,
  PDF: FileText,
  QUIZ: ListChecks,
};

const lessonTypeLabel = {
  VIDEO: "Video",
  READING: "Reading",
  PDF: "PDF",
  QUIZ: "Quiz",
} as const;

function absoluteUrl(path: string): string {
  return `${env.APP_URL.replace(/\/$/, "")}${path}`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  await connection();
  const { slug } = await params;
  const course = await db.course.findUnique({
    where: { slug },
    select: { title: true, summary: true, status: true, coverImageKey: true },
  });
  if (!course || course.status !== "PUBLISHED") {
    return { title: "Course" };
  }
  const url = absoluteUrl(`/courses/${slug}`);
  const image = course.coverImageKey ? absoluteUrl(publicFilePath(course.coverImageKey)) : undefined;
  return {
    title: course.title,
    description: course.summary,
    alternates: { canonical: url },
    openGraph: {
      title: course.title,
      description: course.summary,
      url,
      type: "website",
      images: image ? [{ url: image, alt: course.title }] : undefined,
    },
  };
}

export default async function CourseLandingPage({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug } = await params;
  const course = await db.course.findUnique({
    where: { slug },
    select: {
      id: true,
      title: true,
      slug: true,
      summary: true,
      description: true,
      learningOutcomes: true,
      coverImageKey: true,
      status: true,
      certificateEnabled: true,
      ownerId: true,
      owner: { select: { name: true, bio: true } },
      modules: {
        orderBy: { position: "asc" },
        select: {
          id: true,
          title: true,
          isDraft: true,
          pendingRemoval: true,
          lessons: {
            orderBy: { position: "asc" },
            select: {
              id: true,
              title: true,
              type: true,
              estimatedMinutes: true,
              isDraft: true,
              pendingRemoval: true,
            },
          },
        },
      },
    },
  });

  if (!course || course.status !== "PUBLISHED") {
    notFound();
  }

  const user = await getCurrentUser();
  const enrollment = user
    ? await db.enrollment.findUnique({
        where: { userId_courseId: { userId: user.id, courseId: course.id } },
        select: {
          leftAt: true,
          lastLessonId: true,
          lessonProgress: { select: { lessonId: true, status: true } },
        },
      })
    : null;
  const completed = new Set(
    enrollment?.lessonProgress.filter((row) => row.status === "COMPLETED").map((row) => row.lessonId) ?? [],
  );
  const lessons = visibleLessonIds(
    course.modules.map((module) => ({
      ...module,
      lessons: module.lessons.map((lesson) => ({ ...lesson, completed: completed.has(lesson.id) })),
    })),
  );
  const totalMinutes = course.modules.reduce(
    (sum, module) =>
      sum +
      module.lessons.reduce(
        (lessonSum, lesson) =>
          lessonVisibleToStudents(lesson, module) ? lessonSum + lesson.estimatedMinutes : lessonSum,
        0,
      ),
    0,
  );
  const nextLessonId = continueLessonId(lessons, enrollment?.lastLessonId ?? null);
  const enrolled = enrollmentIsCurrent(enrollment);
  const threshold = await getSetting("certificateThresholdPercent");
  const enrollNext = `/courses/${course.slug}/enroll`;

  return (
    <article className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-10 sm:py-14">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(280px,360px)] lg:items-start">
        <div className="flex flex-col gap-5">
          <p className="text-sm font-medium tracking-wide text-primary uppercase">{course.owner.name}</p>
          <h1 className="font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl lg:text-5xl">
            {course.title}
          </h1>
          <p className="max-w-2xl text-base text-muted-foreground sm:text-lg">{course.summary}</p>
          <p className="text-sm text-muted-foreground">
            {lessons.length === 1 ? "1 lesson" : `${lessons.length} lessons`} · {formatEstimatedTime(totalMinutes)}
          </p>
          {course.certificateEnabled ? (
            <p className="rounded-xl border border-primary/15 bg-primary/5 px-4 py-3 text-sm">
              {certificateNote(threshold)}
            </p>
          ) : null}
          <CourseCta
            slug={course.slug}
            enrolled={enrolled}
            nextLessonId={nextLessonId}
            enrollNext={enrollNext}
            role={user?.role ?? null}
            isOwner={user?.id === course.ownerId}
          />
        </div>
        <div className="relative aspect-video overflow-hidden rounded-2xl bg-muted shadow-[0_24px_50px_-28px_oklch(0.4_0.08_55/0.45)] ring-1 ring-foreground/10">
          {course.coverImageKey ? (
            <Image
              src={publicFilePath(course.coverImageKey)}
              alt=""
              fill
              priority
              sizes="(min-width: 1024px) 360px, 100vw"
              className="object-cover"
            />
          ) : (
            <div
              aria-hidden
              className="absolute inset-0 bg-[linear-gradient(145deg,oklch(0.42_0.09_45),oklch(0.58_0.14_70)_50%,oklch(0.78_0.1_85))]"
            />
          )}
        </div>
      </div>

      <div className="max-w-3xl text-sm leading-6 [&_a]:underline [&_p+p]:mt-3" dangerouslySetInnerHTML={{ __html: sanitizeRichText(course.description) }} />

      {course.learningOutcomes.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="font-heading text-2xl font-semibold tracking-tight">What you&apos;ll learn</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {course.learningOutcomes.map((outcome) => (
              <li
                key={outcome}
                className="rounded-xl border border-border/80 bg-card/70 px-4 py-3 text-sm leading-6"
              >
                {outcome}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-2xl font-semibold tracking-tight">Syllabus</h2>
        {course.modules
          .filter((module) => module.lessons.some((lesson) => lessonVisibleToStudents(lesson, module)))
          .map((module, index) => (
          <details key={module.id} open={index === 0} className="rounded-xl border border-border/80 bg-card/60 px-4 py-3">
            <summary className="cursor-pointer font-medium">{module.title}</summary>
            <ul className="mt-3 flex flex-col gap-2">
              {module.lessons.filter((lesson) => lessonVisibleToStudents(lesson, module)).map((lesson) => {
                const Icon = lessonIcons[lesson.type];
                return (
                  <li key={lesson.id} className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex min-w-0 items-center gap-2">
                      <Icon aria-hidden className="size-4 shrink-0" />
                      <span className="sr-only">{lessonTypeLabel[lesson.type]}</span>
                      <span className="truncate">{lesson.title}</span>
                    </span>
                    <span className="shrink-0 text-muted-foreground">{lesson.estimatedMinutes} min</span>
                  </li>
                );
              })}
            </ul>
          </details>
        ))}
      </section>

      <section className="flex flex-col gap-2 rounded-2xl border border-border/80 bg-card/70 p-5">
        <h2 className="font-heading text-2xl font-semibold tracking-tight">Teacher</h2>
        <p className="font-medium">{course.owner.name}</p>
        {course.owner.bio ? <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{course.owner.bio}</p> : null}
      </section>
    </article>
  );
}

function CourseCta({
  slug,
  enrolled,
  nextLessonId,
  enrollNext,
  role,
  isOwner,
}: {
  slug: string;
  enrolled: boolean;
  nextLessonId: string | null;
  enrollNext: string;
  role: "STUDENT" | "TEACHER" | "ADMIN" | null;
  isOwner: boolean;
}) {
  if (role === "ADMIN" || (role === "TEACHER" && isOwner)) {
    return (
      <Button asChild className="w-fit">
        <Link href={nextLessonId ? `/learn/${slug}/${nextLessonId}?preview=1` : `/learn/${slug}?preview=1`}>
          Preview course
        </Link>
      </Button>
    );
  }
  if (role === "TEACHER") {
    return <p>Only students can enroll.</p>;
  }
  if (enrolled && nextLessonId) {
    return (
      <Button asChild className="w-fit">
        <Link href={`/learn/${slug}/${nextLessonId}`}>Continue learning</Link>
      </Button>
    );
  }
  if (enrolled) {
    return (
      <Button asChild className="w-fit">
        <Link href={`/learn/${slug}`}>Continue learning</Link>
      </Button>
    );
  }
  if (role === "STUDENT") {
    return (
      <Button asChild className="w-fit">
        <Link href={enrollNext}>Enroll for free</Link>
      </Button>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button asChild className="w-fit">
        <Link href={`/signup?next=${encodeURIComponent(enrollNext)}`}>Enroll for free</Link>
      </Button>
      <Link className="text-sm underline" href={`/login?next=${encodeURIComponent(enrollNext)}`}>
        Log in
      </Link>
    </div>
  );
}
