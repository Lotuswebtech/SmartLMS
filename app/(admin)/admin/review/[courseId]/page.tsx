import Link from "next/link";
import { notFound } from "next/navigation";
import { ReviewActions } from "@/components/admin/review-actions";
import { LocalDate } from "@/components/local-date";
import { Badge } from "@/components/ui/badge";
import type { CourseStatusName } from "@/lib/domain/course-status";
import { reviewItemLabel } from "@/lib/domain/publishing";
import { db } from "@/lib/db";
import { sanitizeRichText } from "@/lib/sanitize";

export const instant = false;

const auditLabels: Record<string, string> = {
  "course.submitted": "Submitted for review",
  "course.published": "Published",
  "course.update_published": "Published an update",
  "course.changes_requested": "Requested changes",
  "course.unpublished": "Unpublished",
  "course.republished": "Published again",
  "course.owner_reassigned": "Reassigned the owner",
};

export default async function ReviewCoursePage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const [course, teachers, events] = await Promise.all([
    db.course.findUnique({
      where: { id: courseId },
      select: {
        id: true,
        title: true,
        slug: true,
        summary: true,
        description: true,
        status: true,
        reviewComment: true,
        pendingStructuralChanges: true,
        submittedAt: true,
        publishedAt: true,
        owner: { select: { id: true, name: true } },
        category: { select: { name: true } },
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
                quiz: {
                  select: {
                    questions: {
                      orderBy: { position: "asc" },
                      select: { id: true, text: true, isDraft: true, pendingRemoval: true },
                    },
                  },
                },
              },
            },
          },
        },
      },
    }),
    db.user.findMany({
      where: { role: "TEACHER", status: "ACTIVE" },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    db.auditEvent.findMany({
      where: { objectType: "Course", objectId: courseId },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: { id: true, action: true, createdAt: true, actor: { select: { name: true } } },
    }),
  ]);

  if (!course) {
    notFound();
  }

  const label = reviewItemLabel({
    status: course.status as CourseStatusName,
    pendingStructuralChanges: course.pendingStructuralChanges,
  });

  return (
    <section className="flex flex-col gap-6 px-4 py-8">
      <Link href="/admin/review" className="text-sm text-muted-foreground hover:underline">
        Course review
      </Link>
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">{course.title}</h1>
        <Badge variant="outline">{label}</Badge>
      </div>
      <p className="text-sm text-muted-foreground">
        {course.owner.name} · {course.category.name}
        {course.submittedAt ? (
          <>
            {" "}
            · Submitted <LocalDate value={course.submittedAt.toISOString()} />
          </>
        ) : null}
      </p>
      <p>{course.summary}</p>
      <div dangerouslySetInnerHTML={{ __html: sanitizeRichText(course.description) }} />
      {course.reviewComment ? (
        <div className="rounded-lg border p-4">
          <p className="font-medium">Comment sent to the teacher</p>
          <p className="mt-1 whitespace-pre-wrap">{course.reviewComment}</p>
        </div>
      ) : null}
      <div>
        <Link href={`/learn/${course.slug}?preview=1`} className="text-sm underline" target="_blank" rel="noopener noreferrer">
          Preview as student
        </Link>
      </div>
      <div className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">Outline</h2>
        {course.modules.length === 0 ? <p className="text-sm text-muted-foreground">No modules yet.</p> : null}
        {course.modules.map((module) => (
          <div key={module.id} className="rounded-lg border p-4">
            <h3 className="font-medium">
              {module.title}
              <StageText item={module} />
            </h3>
            <ul className="mt-2 flex flex-col gap-2">
              {module.lessons.map((lesson) => (
                <li key={lesson.id} className="text-sm">
                  {lesson.title} · {lesson.type}
                  <StageText item={lesson} />
                  {lesson.quiz ? (
                    <ul className="mt-1 list-disc pl-5 text-muted-foreground">
                      {lesson.quiz.questions.map((question) => (
                        <li key={question.id}>
                          {question.text}
                          <StageText item={question} />
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <ReviewActions
        courseId={course.id}
        status={course.status}
        pendingUpdate={course.pendingStructuralChanges}
        ownerId={course.owner.id}
        teachers={teachers}
      />
      <div className="flex flex-col gap-2">
        <h2 className="text-xl font-semibold">History</h2>
        {events.length === 0 ? <p className="text-sm text-muted-foreground">No history yet.</p> : null}
        <ul className="flex flex-col gap-2">
          {events.map((event) => (
            <li key={event.id} className="text-sm">
              {auditLabels[event.action] ?? event.action} · {event.actor.name} · <LocalDate value={event.createdAt.toISOString()} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function StageText({ item }: { item: { isDraft: boolean; pendingRemoval: boolean } }) {
  if (item.pendingRemoval) {
    return <span className="text-muted-foreground"> · Pending removal</span>;
  }
  if (item.isDraft) {
    return <span className="text-muted-foreground"> · Draft</span>;
  }
  return null;
}
