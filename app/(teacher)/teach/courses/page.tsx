import Link from "next/link";
import { requireRole } from "@/lib/auth/guards";
import { courseStatusLabel, type CourseStatusName } from "@/lib/domain/course-status";
import { db } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LocalDate } from "@/components/local-date";
import { openNotificationAction } from "@/lib/teacher/notification-actions";

export const instant = false;

export default async function TeacherCoursesPage() {
  const user = await requireRole(["TEACHER", "ADMIN"], "/teach/courses");
  const notices = await db.notification.findMany({
    where: { userId: user.id, readAt: null },
    orderBy: { createdAt: "desc" },
    select: { id: true, message: true, createdAt: true },
  });
  const courses = await db.course.findMany({
    where: user.role === "ADMIN" ? {} : { ownerId: user.id },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      status: true,
      updatedAt: true,
      category: { select: { name: true } },
      owner: { select: { name: true } },
      modules: { select: { lessons: { select: { id: true } } } },
    },
  });

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">{user.role === "ADMIN" ? "All courses" : "Your courses"}</h1>
        <Button asChild>
          <Link href="/teach/courses/new">New course</Link>
        </Button>
      </div>
      {notices.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {notices.map((notice) => (
            <li key={notice.id} className="rounded-lg border p-4">
              <p>{notice.message}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                <LocalDate value={notice.createdAt.toISOString()} />
              </p>
              <form className="mt-3" action={openNotificationAction.bind(null, { id: notice.id })}>
                <Button type="submit" size="sm">
                  Open
                </Button>
              </form>
            </li>
          ))}
        </ul>
      ) : null}
      {courses.length === 0 ? (
        <p className="text-muted-foreground">No courses yet. Create one to start building.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {courses.map((course) => {
            const lessonCount = course.modules.reduce((total, module) => total + module.lessons.length, 0);
            return (
              <li key={course.id} className="rounded-lg border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link href={`/teach/courses/${course.id}/builder`} className="text-lg font-medium hover:underline">
                    {course.title}
                  </Link>
                  <Badge variant="outline">{courseStatusLabel[course.status as CourseStatusName]}</Badge>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  {course.category.name} · {lessonCount} {lessonCount === 1 ? "lesson" : "lessons"} · Updated{" "}
                  <LocalDate value={course.updatedAt.toISOString()} />
                </p>
                {user.role === "ADMIN" ? <p className="mt-1 text-sm">Owner: {course.owner.name}</p> : null}
                <Link className="mt-2 inline-block text-sm underline" href={`/teach/courses/${course.id}/reports`}>
                  Reports
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
