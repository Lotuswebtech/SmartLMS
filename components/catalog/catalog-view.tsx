import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { CourseCard } from "@/components/catalog/course-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { searchCatalog } from "@/lib/catalog/search";
import { db } from "@/lib/db";
import {
  CATALOG_PAGE_SIZE,
  catalogHref,
  parseCatalogPage,
  parseCatalogSort,
} from "@/lib/domain/catalog";

export async function CatalogView({
  categorySlug,
  searchParams,
}: {
  categorySlug?: string;
  searchParams: Promise<{ category?: string; q?: string; sort?: string; page?: string }>;
}) {
  await connection();
  const params = await searchParams;
  const q = params.q?.trim().slice(0, 200) ?? "";
  const sort = parseCatalogSort(params.sort);
  const page = parseCatalogPage(params.page);
  const selectedSlug = categorySlug ?? params.category?.trim() ?? "";

  const [categories, selected] = await Promise.all([
    db.category.findMany({
      orderBy: { position: "asc" },
      select: { id: true, name: true, slug: true },
    }),
    selectedSlug
      ? db.category.findUnique({ where: { slug: selectedSlug }, select: { name: true, slug: true } })
      : Promise.resolve(null),
  ]);

  if (categorySlug && !selected) {
    notFound();
  }

  const activeSlug = selected?.slug;
  const { courses, total } = await searchCatalog({
    q,
    categorySlug: activeSlug,
    sort,
    page,
  });
  const totalPages = Math.max(1, Math.ceil(total / CATALOG_PAGE_SIZE));
  const formAction = activeSlug && categorySlug ? `/courses/category/${activeSlug}` : "/courses";

  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">{selected && categorySlug ? selected.name : "Courses"}</h1>
        <p className="text-muted-foreground">Free courses. Enroll and start the first lesson.</p>
      </div>

      <form action={formAction} method="get" className="flex flex-col gap-3 sm:flex-row sm:items-end">
        {activeSlug && !categorySlug ? <input type="hidden" name="category" value={activeSlug} /> : null}
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <label htmlFor="catalog-search" className="text-sm font-medium">
            Search
          </label>
          <Input id="catalog-search" name="q" defaultValue={q} maxLength={200} placeholder="Search courses" />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="catalog-sort" className="text-sm font-medium">
            Sort
          </label>
          <select
            id="catalog-sort"
            name="sort"
            defaultValue={sort}
            className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm"
          >
            <option value="newest">Newest</option>
            <option value="title">Title A–Z</option>
          </select>
        </div>
        <Button type="submit">Search</Button>
      </form>

      <nav aria-label="Categories" className="flex flex-wrap gap-2">
        <Button variant={activeSlug ? "outline" : "default"} size="sm" asChild>
          <Link href={catalogHref({ q, sort })}>All</Link>
        </Button>
        {categories.map((category) => (
          <Button key={category.id} variant={category.slug === activeSlug ? "default" : "outline"} size="sm" asChild>
            <Link
              href={catalogHref({ categorySlug: category.slug, q, sort })}
              aria-current={category.slug === activeSlug ? "page" : undefined}
            >
              {category.name}
            </Link>
          </Button>
        ))}
      </nav>

      {courses.length === 0 ? (
        <div className="flex flex-col gap-3 rounded-lg border p-6">
          <p>No courses found</p>
          <Button variant="outline" asChild className="w-fit">
            <Link href="/courses">Browse all courses</Link>
          </Button>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <li key={course.id}>
              <CourseCard course={course} />
            </li>
          ))}
        </ul>
      )}

      {totalPages > 1 ? (
        <nav aria-label="Pages" className="flex items-center gap-3">
          {page > 1 ? (
            <Button variant="outline" asChild>
              <Link href={catalogHref({ categorySlug: activeSlug, q, sort, page: page - 1 })}>Previous</Link>
            </Button>
          ) : null}
          <p className="text-sm text-muted-foreground">
            Page {Math.min(page, totalPages)} of {totalPages}
          </p>
          {page < totalPages ? (
            <Button variant="outline" asChild>
              <Link href={catalogHref({ categorySlug: activeSlug, q, sort, page: page + 1 })}>Next</Link>
            </Button>
          ) : null}
        </nav>
      ) : null}
    </section>
  );
}
