import Link from "next/link";
import { courseStatusLabel, type CourseStatusName } from "@/lib/domain/course-status";
import { isReviewTab, reviewItemLabel, reviewTabs, type ReviewTab } from "@/lib/domain/publishing";
import { db } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { LocalDate } from "@/components/local-date";

export const instant = false;

export default async function ReviewQueuePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const query = await searchParams;
  const tab: ReviewTab = query.tab && isReviewTab(query.tab) ? query.tab : "in_review";
  const courses = await db.course.findMany({
    where: reviewWhere(tab),
    orderBy: tab === "in_review" ? { submittedAt: "asc" } : { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      status: true,
      submittedAt: true,
      updatedAt: true,
      pendingStructuralChanges: true,
      category: { select: { name: true } },
      owner: { select: { name: true } },
      modules: { select: { lessons: { select: { id: true } } } },
    },
  });

  return (
    <section className="flex flex-col gap-6 px-4 py-8">
      <h1 className="text-3xl font-semibold tracking-tight">Course review</h1>
      <div className="flex flex-wrap gap-2">
        {reviewTabs.map((item) => (
          <Link
            key={item.id}
            href={`/admin/review?tab=${item.id}`}
            aria-current={item.id === tab ? "page" : undefined}
            className={`rounded-md border px-3 py-1.5 text-sm ${item.id === tab ? "bg-muted font-medium" : "hover:bg-muted"}`}
          >
            {item.label}
          </Link>
        ))}
      </div>
      {courses.length === 0 ? (
        <p className="text-muted-foreground">Nothing is in this list.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {courses.map((course) => {
            const lessonCount = course.modules.reduce((total, module) => total + module.lessons.length, 0);
            const label = reviewItemLabel({
              status: course.status as CourseStatusName,
              pendingStructuralChanges: course.pendingStructuralChanges,
            });
            return (
              <li key={course.id} className="rounded-lg border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link href={`/admin/review/${course.id}`} className="text-lg font-medium hover:underline">
                    {course.title}
                  </Link>
                  <Badge variant="outline">{label}</Badge>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  {course.owner.name} · {course.category.name} · {lessonCount} {lessonCount === 1 ? "lesson" : "lessons"} ·{" "}
                  {tab === "in_review" ? "Submitted" : courseStatusLabel[course.status as CourseStatusName]}{" "}
                  <LocalDate value={(tab === "in_review" ? course.submittedAt : course.updatedAt)?.toISOString() ?? null} />
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function reviewWhere(tab: ReviewTab) {
  if (tab === "in_review") {
    return { OR: [{ status: "IN_REVIEW" as const }, { status: "PUBLISHED" as const, pendingStructuralChanges: true }] };
  }
  if (tab === "published") {
    return { status: "PUBLISHED" as const };
  }
  if (tab === "unpublished") {
    return { status: "UNPUBLISHED" as const };
  }
  if (tab === "changes_requested") {
    return { status: "CHANGES_REQUESTED" as const };
  }
  return { status: "DRAFT" as const };
}
