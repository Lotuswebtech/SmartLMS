import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import {
  averageProgress,
  averageScore,
  completionRate,
  enrollmentStatusLabel,
  isActiveStudent,
  passRate,
} from "@/lib/domain/metrics";

export const REPORT_PAGE_SIZE = 20;

export const studentSorts = ["name", "email", "enrolled", "progress", "activity", "status"] as const;
export type StudentSort = (typeof studentSorts)[number];

const sortSql: Record<StudentSort, string> = {
  name: "u.name",
  email: "u.email",
  enrolled: 'e."enrolledAt"',
  progress: 'e."progressPercent"',
  activity: '"lastActivity"',
  status: "e.status",
};

export type ReportStudent = {
  enrollmentId: string;
  name: string;
  email: string;
  enrolledAt: string;
  progressPercent: number;
  lastActivityAt: string | null;
  statusLabel: string;
};

export type ReportQuiz = {
  id: string;
  title: string;
  attempts: number;
  averageScore: number | null;
  passRate: number | null;
  hardestQuestions: { questionId: string; text: string; wrong: number }[];
};

export type ReportLesson = { id: string; title: string; completed: number };

export type CourseReport = {
  enrolled: number;
  completed: number;
  completionRate: number | null;
  averageProgress: number | null;
  students: ReportStudent[];
  studentTotal: number;
  quizzes: ReportQuiz[];
  lessons: ReportLesson[];
};

export function parseStudentSort(value: string | undefined): StudentSort {
  return studentSorts.includes(value as StudentSort) ? (value as StudentSort) : "name";
}

export function parseSortDirection(value: string | undefined): "asc" | "desc" {
  return value === "desc" ? "desc" : "asc";
}

export function searchPattern(query: string): string {
  return `%${query.replace(/[\\%_]/g, (character) => `\\${character}`)}%`;
}

export async function loadCourseReport(
  courseId: string,
  options: { query: string; sort: StudentSort; direction: "asc" | "desc"; page: number; now: Date },
): Promise<CourseReport> {
  const query = options.query.trim().slice(0, 80);
  const pattern = searchPattern(query);
  const order = Prisma.raw(
    `${sortSql[options.sort]} ${options.direction === "asc" ? "ASC" : "DESC"} NULLS LAST`,
  );

  const [summaryRows, countRows, studentRows, quizRows, wrongRows, lessonRows] = await Promise.all([
    db.$queryRaw<Array<{ enrolled: number; completed: number; progressTotal: number }>>(Prisma.sql`
      SELECT
        COUNT(e.id)::int AS enrolled,
        COUNT(e.id) FILTER (WHERE e.status = 'COMPLETED')::int AS completed,
        COALESCE(SUM(e."progressPercent"), 0)::int AS "progressTotal"
      FROM "Enrollment" e
      INNER JOIN "User" u ON u.id = e."userId" AND u.role = 'STUDENT'
      WHERE e."courseId" = ${courseId}
    `),
    db.$queryRaw<Array<{ total: number }>>(Prisma.sql`
      SELECT COUNT(e.id)::int AS total
      FROM "Enrollment" e
      INNER JOIN "User" u ON u.id = e."userId" AND u.role = 'STUDENT'
      WHERE e."courseId" = ${courseId}
        AND (${query} = '' OR u.name ILIKE ${pattern} ESCAPE '\\' OR u.email ILIKE ${pattern} ESCAPE '\\')
    `),
    db.$queryRaw<
      Array<{
        enrollmentId: string;
        name: string;
        email: string;
        enrolledAt: Date;
        progressPercent: number;
        lastActivity: Date | null;
        status: "ACTIVE" | "COMPLETED";
      }>
    >(Prisma.sql`
      SELECT
        e.id AS "enrollmentId",
        u.name,
        u.email,
        e."enrolledAt",
        e."progressPercent",
        e.status,
        (
          SELECT MAX(activity_at) FROM (
            SELECT MAX(lp."completedAt") AS activity_at
            FROM "LessonProgress" lp
            WHERE lp."enrollmentId" = e.id AND lp.status = 'COMPLETED'
            UNION ALL
            SELECT MAX(qa."submittedAt")
            FROM "QuizAttempt" qa
            WHERE qa."enrollmentId" = e.id AND qa."submittedAt" IS NOT NULL
          ) activity
        ) AS "lastActivity"
      FROM "Enrollment" e
      INNER JOIN "User" u ON u.id = e."userId" AND u.role = 'STUDENT'
      WHERE e."courseId" = ${courseId}
        AND (${query} = '' OR u.name ILIKE ${pattern} ESCAPE '\\' OR u.email ILIKE ${pattern} ESCAPE '\\')
      ORDER BY ${order}, u.name ASC
      LIMIT ${REPORT_PAGE_SIZE}
      OFFSET ${Math.max(0, options.page - 1) * REPORT_PAGE_SIZE}
    `),
    db.$queryRaw<
      Array<{ id: string; title: string; attempts: number; scoreTotal: number; passed: number }>
    >(Prisma.sql`
      SELECT
        q.id,
        l.title,
        COUNT(qa.id) FILTER (WHERE qa."submittedAt" IS NOT NULL AND u.role = 'STUDENT')::int AS attempts,
        COALESCE(SUM(qa."scorePercent") FILTER (WHERE qa."submittedAt" IS NOT NULL AND u.role = 'STUDENT'), 0)::int AS "scoreTotal",
        COUNT(qa.id) FILTER (WHERE qa."submittedAt" IS NOT NULL AND qa.passed = true AND u.role = 'STUDENT')::int AS passed
      FROM "Quiz" q
      INNER JOIN "Lesson" l ON l.id = q."lessonId"
      INNER JOIN "Module" m ON m.id = l."moduleId"
      LEFT JOIN "QuizAttempt" qa ON qa."quizId" = q.id
      LEFT JOIN "Enrollment" e ON e.id = qa."enrollmentId"
      LEFT JOIN "User" u ON u.id = e."userId"
      WHERE m."courseId" = ${courseId}
      GROUP BY q.id, l.title, m.position, l.position
      ORDER BY m.position ASC, l.position ASC
    `),
    db.$queryRaw<Array<{ quizId: string; questionId: string; text: string; wrong: number }>>(Prisma.sql`
      SELECT q.id AS "quizId", qu.id AS "questionId", qu.text, COUNT(*)::int AS wrong
      FROM "QuizAttempt" qa
      INNER JOIN "Enrollment" e ON e.id = qa."enrollmentId"
      INNER JOIN "User" u ON u.id = e."userId" AND u.role = 'STUDENT'
      INNER JOIN "Quiz" q ON q.id = qa."quizId"
      INNER JOIN "Lesson" l ON l.id = q."lessonId"
      INNER JOIN "Module" m ON m.id = l."moduleId"
      CROSS JOIN LATERAL jsonb_each_text(qa.answers::jsonb) AS ans(key, value)
      INNER JOIN "Question" qu ON qu.id = ans.key AND qu."quizId" = q.id
      WHERE m."courseId" = ${courseId}
        AND qa."submittedAt" IS NOT NULL
        AND jsonb_typeof(qa.answers::jsonb) = 'object'
        AND ans.value <> qu."correctOptionId"
      GROUP BY q.id, qu.id, qu.text
    `),
    db.$queryRaw<Array<{ id: string; title: string; completed: number }>>(Prisma.sql`
      SELECT
        l.id,
        l.title,
        COUNT(u.id)::int AS completed
      FROM "Lesson" l
      INNER JOIN "Module" m ON m.id = l."moduleId"
      LEFT JOIN "LessonProgress" lp ON lp."lessonId" = l.id AND lp.status = 'COMPLETED'
      LEFT JOIN "Enrollment" e ON e.id = lp."enrollmentId"
      LEFT JOIN "User" u ON u.id = e."userId" AND u.role = 'STUDENT'
      WHERE m."courseId" = ${courseId}
        AND m."isDraft" = false
        AND m."pendingRemoval" = false
        AND l."isDraft" = false
        AND l."pendingRemoval" = false
      GROUP BY l.id, l.title, m.position, l.position
      ORDER BY m.position ASC, l.position ASC
    `),
  ]);

  const summary = summaryRows[0] ?? { enrolled: 0, completed: 0, progressTotal: 0 };
  const wrongByQuiz = new Map<string, ReportQuiz["hardestQuestions"]>();
  for (const row of wrongRows) {
    const list = wrongByQuiz.get(row.quizId) ?? [];
    list.push({ questionId: row.questionId, text: row.text, wrong: Number(row.wrong) });
    wrongByQuiz.set(row.quizId, list);
  }

  return {
    enrolled: Number(summary.enrolled),
    completed: Number(summary.completed),
    completionRate: completionRate(Number(summary.completed), Number(summary.enrolled)),
    averageProgress: averageProgress(Number(summary.progressTotal), Number(summary.enrolled)),
    studentTotal: Number(countRows[0]?.total ?? 0),
    students: studentRows.map((student) => ({
      enrollmentId: student.enrollmentId,
      name: student.name,
      email: student.email,
      enrolledAt: student.enrolledAt.toISOString(),
      progressPercent: student.progressPercent,
      lastActivityAt: student.lastActivity ? student.lastActivity.toISOString() : null,
      statusLabel: enrollmentStatusLabel(student.status, isActiveStudent(student.lastActivity, options.now)),
    })),
    quizzes: quizRows.map((quiz) => ({
      id: quiz.id,
      title: quiz.title,
      attempts: Number(quiz.attempts),
      averageScore: averageScore(Number(quiz.scoreTotal), Number(quiz.attempts)),
      passRate: passRate(Number(quiz.passed), Number(quiz.attempts)),
      hardestQuestions: (wrongByQuiz.get(quiz.id) ?? [])
        .sort((a, b) => b.wrong - a.wrong || a.questionId.localeCompare(b.questionId))
        .slice(0, 3),
    })),
    lessons: lessonRows.map((lesson) => ({
      id: lesson.id,
      title: lesson.title,
      completed: Number(lesson.completed),
    })),
  };
}

export async function loadCourseStudentsForExport(
  courseId: string,
  options: { query: string; sort: StudentSort; direction: "asc" | "desc"; now: Date },
): Promise<ReportStudent[]> {
  const students: ReportStudent[] = [];
  let page = 1;
  let total = Number.POSITIVE_INFINITY;
  while (students.length < total && page < 100) {
    const report = await loadCourseReport(courseId, { ...options, page, now: options.now });
    total = report.studentTotal;
    students.push(...report.students);
    if (report.students.length < REPORT_PAGE_SIZE) {
      break;
    }
    page += 1;
  }
  return students;
}
