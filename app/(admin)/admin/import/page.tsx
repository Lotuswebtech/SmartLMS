import { CourseImport } from "@/components/admin/course-import";
import { db } from "@/lib/db";

export const instant = false;

export default async function ImportPage() {
  const teachers = await db.user.findMany({
    where: { role: "TEACHER", status: "ACTIVE" },
    select: { id: true, name: true, email: true },
    orderBy: { name: "asc" },
  });

  return (
    <section className="flex max-w-3xl flex-col gap-6 px-4 py-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Import a course</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Upload one JSON file and the images and PDFs it names. The course is saved as a draft for the teacher you
          choose. The teacher still submits it, and an admin still publishes it.
        </p>
        <a href="/api/admin/import/sample" className="w-fit text-sm font-medium underline" download>
          Download sample JSON
        </a>
      </div>
      <CourseImport teachers={teachers} />
    </section>
  );
}
