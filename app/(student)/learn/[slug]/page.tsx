import Link from "next/link";
import { forbidden, notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/guards";
import { continueLessonId, enrollmentIsCurrent, visibleLessonIds } from "@/lib/domain/catalog";
import { shouldRecordLearningActivity } from "@/lib/domain/course-status";
import { parseVideoUrl, videoEmbedSrc } from "@/lib/domain/video";
import { sanitizeRichText } from "@/lib/sanitize";
import { publicFilePath } from "@/lib/storage/paths";
import { db } from "@/lib/db";

export const instant = false;

export default async function LearnCoursePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ preview?: string }>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const course = await db.course.findUnique({
    where: { slug },
    select: {
      id: true,
      title: true,
      summary: true,
      description: true,
      status: true,
      ownerId: true,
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
              isDraft: true,
              pendingRemoval: true,
              videoUrl: true,
              bodyHtml: true,
              pdfKey: true,
              pdfDownloadable: true,
            },
          },
        },
      },
    },
  });

  if (!course) {
    notFound();
  }

  if (query.preview === "1") {
    const user = await requireUser(`/learn/${slug}?preview=1`);
    const allowed = user.role === "ADMIN" || (user.role === "TEACHER" && user.id === course.ownerId);
    if (!allowed || shouldRecordLearningActivity(user.role)) {
      forbidden();
    }
    const firstLesson = visibleLessonIds(course.modules)[0];
    if (firstLesson) {
      redirect(`/learn/${slug}/${firstLesson.id}?preview=1`);
    }
    return (
      <CoursePreview
        slug={slug}
        title={course.title}
        summary={course.summary}
        description={course.description}
        modules={course.modules}
      />
    );
  }

  if (course.status === "UNPUBLISHED") {
    const user = await requireUser(`/learn/${slug}`);
    const enrollment = await db.enrollment.findUnique({
      where: { userId_courseId: { userId: user.id, courseId: course.id } },
      select: { status: true, leftAt: true },
    });
    if (
      user.role === "STUDENT" &&
      enrollment &&
      enrollmentIsCurrent(enrollment) &&
      (enrollment.status === "ACTIVE" || enrollment.status === "COMPLETED")
    ) {
      return (
        <section className="mx-auto flex w-full max-w-3xl flex-col gap-3 px-4 py-16">
          <h1 className="text-3xl font-semibold tracking-tight">{course.title}</h1>
          <p>This course is no longer available.</p>
        </section>
      );
    }
    notFound();
  }

  if (course.status !== "PUBLISHED") {
    notFound();
  }

  const user = await requireUser(`/learn/${slug}`);
  if (user.role === "STUDENT") {
    const enrollment = await db.enrollment.findUnique({
      where: { userId_courseId: { userId: user.id, courseId: course.id } },
      select: {
        status: true,
        leftAt: true,
        lastLessonId: true,
        lessonProgress: { select: { lessonId: true, status: true } },
      },
    });
    if (
      enrollment &&
      enrollmentIsCurrent(enrollment) &&
      (enrollment.status === "ACTIVE" || enrollment.status === "COMPLETED")
    ) {
      const completed = new Set(
        enrollment.lessonProgress.filter((row) => row.status === "COMPLETED").map((row) => row.lessonId),
      );
      const lessons = visibleLessonIds(
        course.modules.map((module) => ({
          ...module,
          lessons: module.lessons.map((lesson) => ({ ...lesson, completed: completed.has(lesson.id) })),
        })),
      );
      const target = continueLessonId(lessons, enrollment.lastLessonId);
      if (target) {
        redirect(`/learn/${slug}/${target}`);
      }
    }
  }

  notFound();
}

function CoursePreview({
  slug,
  title,
  summary,
  description,
  modules,
}: {
  slug: string;
  title: string;
  summary: string;
  description: string;
  modules: Array<{
    id: string;
    title: string;
    isDraft: boolean;
    pendingRemoval: boolean;
    lessons: Array<{
      id: string;
      title: string;
      type: "VIDEO" | "READING" | "PDF" | "QUIZ";
      isDraft: boolean;
      pendingRemoval: boolean;
      videoUrl: string | null;
      bodyHtml: string | null;
      pdfKey: string | null;
      pdfDownloadable: boolean;
    }>;
  }>;
}) {
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-10">
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">Preview. Progress is not recorded.</p>
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p>{summary}</p>
        <div dangerouslySetInnerHTML={{ __html: sanitizeRichText(description) }} />
      </div>
      {modules.map((module) => (
        <div key={module.id} className="flex flex-col gap-4">
          <h2 className="text-xl font-semibold">
            {module.title}
            <StageNote item={module} />
          </h2>
          {module.lessons.map((lesson) => (
            <article key={lesson.id} className="flex flex-col gap-3 rounded-lg border p-4">
              <h3 className="text-lg font-medium">
                {lesson.title}
                <StageNote item={lesson} />
              </h3>
              <LessonBody lesson={lesson} slug={slug} />
            </article>
          ))}
        </div>
      ))}
    </section>
  );
}

function StageNote({ item }: { item: { isDraft: boolean; pendingRemoval: boolean } }) {
  if (item.pendingRemoval) {
    return <span className="ml-2 text-sm font-normal text-muted-foreground">Pending removal</span>;
  }
  if (item.isDraft) {
    return <span className="ml-2 text-sm font-normal text-muted-foreground">Draft</span>;
  }
  return null;
}

function LessonBody({
  lesson,
  slug,
}: {
  slug: string;
  lesson: {
    id: string;
    title: string;
    type: "VIDEO" | "READING" | "PDF" | "QUIZ";
    videoUrl: string | null;
    bodyHtml: string | null;
    pdfKey: string | null;
    pdfDownloadable: boolean;
  };
}) {
  if (lesson.type === "VIDEO") {
    const parsed = lesson.videoUrl ? parseVideoUrl(lesson.videoUrl) : null;
    const embed = parsed ? videoEmbedSrc(parsed) : null;
    if (embed) {
      return <iframe title={lesson.title} src={embed} className="aspect-video w-full rounded-lg border" allowFullScreen />;
    }
    if (parsed?.provider === "MP4") {
      return <video controls src={parsed.url} className="aspect-video w-full rounded-lg border" />;
    }
    return <p>No video yet.</p>;
  }

  if (lesson.type === "READING") {
    return <div dangerouslySetInnerHTML={{ __html: sanitizeRichText(lesson.bodyHtml ?? "") }} />;
  }

  if (lesson.type === "PDF") {
    if (!lesson.pdfKey) {
      return <p>No PDF yet.</p>;
    }
    return (
      <div className="flex flex-col gap-2">
        <iframe title={lesson.title} src={publicFilePath(lesson.pdfKey)} className="h-80 w-full rounded-lg border" />
        {lesson.pdfDownloadable ? (
          <a href={publicFilePath(lesson.pdfKey)} className="text-sm underline">
            Download PDF
          </a>
        ) : (
          <p className="text-sm text-muted-foreground">Students cannot download this file.</p>
        )}
      </div>
    );
  }

  return (
    <Link href={`/learn/${slug}/quiz/${lesson.id}?preview=1`} className="text-sm underline">
      Open quiz
    </Link>
  );
}
