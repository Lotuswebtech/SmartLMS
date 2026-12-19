import { requireRole } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { NewCourseForm } from "@/components/teacher/new-course-form";

export const instant = false;

export default async function NewCoursePage() {
  await requireRole(["TEACHER", "ADMIN"], "/teach/courses/new");
  const categories = await db.category.findMany({
    orderBy: { position: "asc" },
    select: { id: true, name: true },
  });

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">New course</h1>
      {categories.length === 0 ? (
        <p>An administrator needs to add a category before a course can be created.</p>
      ) : (
        <NewCourseForm categories={categories} />
      )}
    </section>
  );
}
