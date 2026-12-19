import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import {
  averageScore,
  completionRate,
  fillWeeks,
  type ResolvedRange,
  type WeekPoint,
} from "@/lib/domain/metrics";

export type AnalyticsHeadline = {
  students: number;
  teachers: number;
  publishedCourses: number;
  enrollments: number;
  completions: number;
  certificates: number;
};

export type AnalyticsCourse = {
  id: string;
  title: string;
  teacher: string;
  enrollments: number;
  completions: number;
  completionRate: number | null;
  averageQuizScore: number | null;
};

export const courseSorts = ["course", "teacher", "enrollments", "completions", "rate", "score"] as const;
export type CourseSort = (typeof courseSorts)[number];

export function parseCourseSort(value: string | undefined): CourseSort {
  return courseSorts.includes(value as CourseSort) ? (value as CourseSort) : "course";
}

export async function loadAdminAnalytics(
  range: ResolvedRange,
  sort: CourseSort,
  direction: "asc" | "desc",
): Promise<{ headline: AnalyticsHeadline; courses: AnalyticsCourse[]; weeks: WeekPoint[] }> {
  const from = range.from;
  const to = range.to;
  const [headlineRows, courseRows, signupRows, enrollmentRows] = await Promise.all([
    db.$queryRaw<
      Array<{
        students: number;
        teachers: number;
        publishedCourses: number;
        enrollments: number;
        completions: number;
        certificates: number;
      }>
    >(Prisma.sql`
      SELECT
        (SELECT COUNT(*)::int FROM "User" u
          WHERE u.role = 'STUDENT'
            AND (${from}::timestamptz IS NULL OR u."createdAt" >= ${from})
            AND (${to}::timestamptz IS NULL OR u."createdAt" < ${to})) AS students,
        (SELECT COUNT(*)::int FROM "User" u
          WHERE u.role = 'TEACHER'
            AND (${from}::timestamptz IS NULL OR u."createdAt" >= ${from})
            AND (${to}::timestamptz IS NULL OR u."createdAt" < ${to})) AS teachers,
        (SELECT COUNT(*)::int FROM "Course" c
          WHERE c.status = 'PUBLISHED'
            AND (${from}::timestamptz IS NULL OR c."publishedAt" >= ${from})
            AND (${to}::timestamptz IS NULL OR c."publishedAt" < ${to})) AS "publishedCourses",
        (SELECT COUNT(*)::int FROM "Enrollment" e
          INNER JOIN "User" u ON u.id = e."userId" AND u.role = 'STUDENT'
          WHERE (${from}::timestamptz IS NULL OR e."enrolledAt" >= ${from})
            AND (${to}::timestamptz IS NULL OR e."enrolledAt" < ${to})) AS enrollments,
        (SELECT COUNT(*)::int FROM "Enrollment" e
          INNER JOIN "User" u ON u.id = e."userId" AND u.role = 'STUDENT'
          WHERE e.status = 'COMPLETED'
            AND (${from}::timestamptz IS NULL OR e."completedAt" >= ${from})
            AND (${to}::timestamptz IS NULL OR e."completedAt" < ${to})) AS completions,
        (SELECT COUNT(*)::int FROM "Certificate" cert
          WHERE (${from}::timestamptz IS NULL OR cert."issuedAt" >= ${from})
            AND (${to}::timestamptz IS NULL OR cert."issuedAt" < ${to})) AS certificates
    `),
    db.$queryRaw<
      Array<{
        id: string;
        title: string;
        teacher: string;
        enrollments: number;
        completions: number;
        scoreTotal: number;
        attempts: number;
      }>
    >(Prisma.sql`
      SELECT
        c.id,
        c.title,
        owner.name AS teacher,
        COUNT(DISTINCT e.id) FILTER (WHERE u.role = 'STUDENT')::int AS enrollments,
        COUNT(DISTINCT e.id) FILTER (WHERE u.role = 'STUDENT' AND e.status = 'COMPLETED')::int AS completions,
        COALESCE(SUM(qa."scorePercent") FILTER (WHERE u.role = 'STUDENT' AND qa."submittedAt" IS NOT NULL), 0)::int AS "scoreTotal",
        COUNT(qa.id) FILTER (WHERE u.role = 'STUDENT' AND qa."submittedAt" IS NOT NULL)::int AS attempts
      FROM "Course" c
      INNER JOIN "User" owner ON owner.id = c."ownerId"
      LEFT JOIN "Enrollment" e ON e."courseId" = c.id
        AND (${from}::timestamptz IS NULL OR e."enrolledAt" >= ${from})
        AND (${to}::timestamptz IS NULL OR e."enrolledAt" < ${to})
      LEFT JOIN "User" u ON u.id = e."userId"
      LEFT JOIN "QuizAttempt" qa ON qa."enrollmentId" = e.id
      GROUP BY c.id, c.title, owner.name
    `),
    db.$queryRaw<Array<{ week: string; total: number }>>(Prisma.sql`
      SELECT to_char(date_trunc('week', u."createdAt" AT TIME ZONE 'UTC'), 'YYYY-MM-DD') AS week,
             COUNT(*)::int AS total
      FROM "User" u
      WHERE (${from}::timestamptz IS NULL OR u."createdAt" >= ${from})
        AND (${to}::timestamptz IS NULL OR u."createdAt" < ${to})
      GROUP BY 1
    `),
    db.$queryRaw<Array<{ week: string; total: number }>>(Prisma.sql`
      SELECT to_char(date_trunc('week', e."enrolledAt" AT TIME ZONE 'UTC'), 'YYYY-MM-DD') AS week,
             COUNT(*)::int AS total
      FROM "Enrollment" e
      INNER JOIN "User" u ON u.id = e."userId" AND u.role = 'STUDENT'
      WHERE (${from}::timestamptz IS NULL OR e."enrolledAt" >= ${from})
        AND (${to}::timestamptz IS NULL OR e."enrolledAt" < ${to})
      GROUP BY 1
    `),
  ]);

  const headlineRow = headlineRows[0];
  const courses = courseRows
    .map((course) => ({
      id: course.id,
      title: course.title,
      teacher: course.teacher,
      enrollments: Number(course.enrollments),
      completions: Number(course.completions),
      completionRate: completionRate(Number(course.completions), Number(course.enrollments)),
      averageQuizScore: averageScore(Number(course.scoreTotal), Number(course.attempts)),
    }))
    .sort((a, b) => compareCourses(a, b, sort, direction));

  const weeks = new Map<string, WeekPoint>();
  for (const row of signupRows) {
    weeks.set(row.week, { week: row.week, signups: Number(row.total), enrollments: 0 });
  }
  for (const row of enrollmentRows) {
    const current = weeks.get(row.week) ?? { week: row.week, signups: 0, enrollments: 0 };
    current.enrollments = Number(row.total);
    weeks.set(row.week, current);
  }

  return {
    headline: {
      students: Number(headlineRow?.students ?? 0),
      teachers: Number(headlineRow?.teachers ?? 0),
      publishedCourses: Number(headlineRow?.publishedCourses ?? 0),
      enrollments: Number(headlineRow?.enrollments ?? 0),
      completions: Number(headlineRow?.completions ?? 0),
      certificates: Number(headlineRow?.certificates ?? 0),
    },
    courses,
    weeks: fillWeeks([...weeks.values()], range.from, range.to),
  };
}

function compareCourses(a: AnalyticsCourse, b: AnalyticsCourse, sort: CourseSort, direction: "asc" | "desc"): number {
  const factor = direction === "asc" ? 1 : -1;
  const value = (course: AnalyticsCourse): string | number => {
    if (sort === "teacher") return course.teacher.toLowerCase();
    if (sort === "enrollments") return course.enrollments;
    if (sort === "completions") return course.completions;
    if (sort === "rate") return course.completionRate ?? -1;
    if (sort === "score") return course.averageQuizScore ?? -1;
    return course.title.toLowerCase();
  };
  const left = value(a);
  const right = value(b);
  if (left < right) return -1 * factor;
  if (left > right) return 1 * factor;
  return a.title.localeCompare(b.title);
}
