import { notFound, redirect } from "next/navigation";
import { ResendVerification } from "@/components/auth/resend-verification";
import { requireUser } from "@/lib/auth/guards";
import { enrollStudent } from "@/lib/catalog/enroll";
import { db } from "@/lib/db";
import { visibleLessonIds } from "@/lib/domain/catalog";

export const instant = false;

export default async function EnrollPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const course = await db.course.findUnique({
    where: { slug },
    select: {
      id: true,
      status: true,
      ownerId: true,
      modules: {
        orderBy: { position: "asc" },
        select: {
          isDraft: true,
          pendingRemoval: true,
          lessons: {
            orderBy: { position: "asc" },
            select: { id: true, isDraft: true, pendingRemoval: true },
          },
        },
      },
    },
  });
  if (!course || course.status !== "PUBLISHED") {
    notFound();
  }

  const user = await requireUser(`/courses/${slug}/enroll`);
  if (user.role === "ADMIN" || (user.role === "TEACHER" && user.id === course.ownerId)) {
    redirect(`/learn/${slug}?preview=1`);
  }
  if (user.role !== "STUDENT") {
    redirect(`/courses/${slug}`);
  }
  if (!user.emailVerified) {
    return (
      <section className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 py-16">
        <h1 className="text-3xl font-semibold tracking-tight">Please verify your email to enroll</h1>
        <ResendVerification />
      </section>
    );
  }

  await enrollStudent(user.id, course.id);
  const firstLesson = visibleLessonIds(course.modules)[0];
  redirect(firstLesson ? `/learn/${slug}/${firstLesson.id}` : `/learn/${slug}`);
}
