import { CategoryManager } from "@/components/admin/category-manager";
import { db } from "@/lib/db";

export const instant = false;

export default async function CategoriesPage() {
  const categories = await db.category.findMany({
    orderBy: { position: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      _count: { select: { courses: true } },
    },
  });

  return (
    <section className="flex max-w-3xl flex-col gap-6 px-4 py-8">
      <h1 className="text-3xl font-semibold tracking-tight">Categories</h1>
      <CategoryManager
        categories={categories.map((category) => ({
          id: category.id,
          name: category.name,
          slug: category.slug,
          description: category.description ?? "",
          courseCount: category._count.courses,
        }))}
      />
    </section>
  );
}
