import Link from "next/link";
import { CourseCard } from "@/components/catalog/course-card";
import { Button } from "@/components/ui/button";
import { searchCatalog } from "@/lib/catalog/search";
import { db } from "@/lib/db";
import { HOME_COURSE_LIMIT } from "@/lib/domain/catalog";

export const instant = false;

export default async function HomePage() {
  const [{ courses }, categories] = await Promise.all([
    searchCatalog({ sort: "newest", page: 1, pageSize: HOME_COURSE_LIMIT }),
    db.category.findMany({
      orderBy: { position: "asc" },
      select: { id: true, name: true, slug: true },
    }),
  ]);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 py-16">
      <section className="flex max-w-3xl flex-col gap-6">
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-5xl">
          Learn something meaningful — free
        </h1>
        <p className="max-w-xl text-base text-muted-foreground sm:text-lg">
          Structured courses with video, reading, quizzes, and a certificate when you finish. Built for learners of
          Hindu Heritage Foundation of America.
        </p>
        <div>
          <Button asChild size="lg">
            <Link href="/courses">Browse courses</Link>
          </Button>
        </div>
      </section>

      {categories.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold">Categories</h2>
          <nav aria-label="Categories" className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <Button key={category.id} variant="outline" asChild>
                <Link href={`/courses/category/${category.slug}`}>{category.name}</Link>
              </Button>
            ))}
          </nav>
        </section>
      ) : null}

      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">Newest courses</h2>
        {courses.length === 0 ? (
          <p className="text-muted-foreground">Published courses will appear here.</p>
        ) : (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <li key={course.id}>
                <CourseCard course={course} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
