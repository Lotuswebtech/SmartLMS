import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import {
  CATALOG_PAGE_SIZE,
  escapeIlike,
  isShortSearch,
  type CatalogSort,
} from "@/lib/domain/catalog";

export type CatalogCourse = {
  id: string;
  title: string;
  slug: string;
  summary: string;
  coverImageKey: string | null;
  certificateEnabled: boolean;
  publishedAt: Date | null;
  categoryName: string;
  categorySlug: string;
  teacherName: string;
  lessonCount: number;
  totalMinutes: number;
};

const lessonFilter = Prisma.sql`
  m."courseId" = c.id
  AND m."isDraft" = false
  AND m."pendingRemoval" = false
  AND l."isDraft" = false
  AND l."pendingRemoval" = false
`;

function searchClause(q: string): Prisma.Sql {
  const term = q.trim();
  if (!term) {
    return Prisma.empty;
  }
  if (isShortSearch(term)) {
    const pattern = `%${escapeIlike(term)}%`;
    return Prisma.sql`AND (
      c.title ILIKE ${pattern} ESCAPE '\\'
      OR c.summary ILIKE ${pattern} ESCAPE '\\'
      OR c.description ILIKE ${pattern} ESCAPE '\\'
    )`;
  }
  return Prisma.sql`AND c."searchVector" @@ websearch_to_tsquery('english', ${term})`;
}

function categoryClause(categorySlug?: string): Prisma.Sql {
  if (!categorySlug) {
    return Prisma.empty;
  }
  return Prisma.sql`AND cat.slug = ${categorySlug}`;
}

function orderClause(sort: CatalogSort): Prisma.Sql {
  if (sort === "title") {
    return Prisma.sql`ORDER BY c.title ASC`;
  }
  return Prisma.sql`ORDER BY c."publishedAt" DESC NULLS LAST, c.title ASC`;
}

async function queryCourses(input: {
  q: string;
  categorySlug?: string;
  sort: CatalogSort;
  page: number;
  pageSize: number;
  search: Prisma.Sql;
}): Promise<{ courses: CatalogCourse[]; total: number }> {
  const offset = (input.page - 1) * input.pageSize;
  const category = categoryClause(input.categorySlug);
  const [courses, totals] = await Promise.all([
    db.$queryRaw<CatalogCourse[]>(Prisma.sql`
      SELECT
        c.id,
        c.title,
        c.slug,
        c.summary,
        c."coverImageKey",
        c."certificateEnabled",
        c."publishedAt",
        cat.name AS "categoryName",
        cat.slug AS "categorySlug",
        u.name AS "teacherName",
        (
          SELECT COUNT(*)::int
          FROM "Lesson" l
          INNER JOIN "Module" m ON m.id = l."moduleId"
          WHERE ${lessonFilter}
        ) AS "lessonCount",
        (
          SELECT COALESCE(SUM(l."estimatedMinutes"), 0)::int
          FROM "Lesson" l
          INNER JOIN "Module" m ON m.id = l."moduleId"
          WHERE ${lessonFilter}
        ) AS "totalMinutes"
      FROM "Course" c
      INNER JOIN "Category" cat ON cat.id = c."categoryId"
      INNER JOIN "User" u ON u.id = c."ownerId"
      WHERE c.status = 'PUBLISHED'
      ${category}
      ${input.search}
      ${orderClause(input.sort)}
      LIMIT ${input.pageSize}
      OFFSET ${offset}
    `),
    db.$queryRaw<Array<{ total: number }>>(Prisma.sql`
      SELECT COUNT(*)::int AS total
      FROM "Course" c
      INNER JOIN "Category" cat ON cat.id = c."categoryId"
      WHERE c.status = 'PUBLISHED'
      ${category}
      ${input.search}
    `),
  ]);

  return {
    courses: courses.map((course) => ({
      ...course,
      lessonCount: Number(course.lessonCount),
      totalMinutes: Number(course.totalMinutes),
    })),
    total: Number(totals[0]?.total ?? 0),
  };
}

/** Published courses only. Full-text search, with a plain match for very short terms (F2.3). */
export async function searchCatalog(input: {
  q?: string;
  categorySlug?: string;
  sort?: CatalogSort;
  page?: number;
  pageSize?: number;
}): Promise<{ courses: CatalogCourse[]; total: number }> {
  const q = input.q?.trim().slice(0, 200) ?? "";
  const pageSize = input.pageSize ?? CATALOG_PAGE_SIZE;
  const query = {
    q,
    categorySlug: input.categorySlug,
    sort: input.sort ?? "newest",
    page: input.page ?? 1,
    pageSize,
  };
  try {
    return await queryCourses({ ...query, search: searchClause(q) });
  } catch (error) {
    if (!q || isShortSearch(q)) {
      throw error;
    }
    return queryCourses({ ...query, search: searchClause(q.slice(0, 2)) });
  }
}
