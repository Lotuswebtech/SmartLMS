import Link from "next/link";
import { notFound, forbidden } from "next/navigation";
import { DropOffChart } from "@/components/reports/drop-off-chart";
import { GrantAttempts } from "@/components/reports/grant-attempts";
import { LocalDate } from "@/components/local-date";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requireRole } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { formatPercent } from "@/lib/domain/metrics";
import {
  REPORT_PAGE_SIZE,
  loadCourseReport,
  parseSortDirection,
  parseStudentSort,
  type StudentSort,
} from "@/lib/reports/course-report";

export const instant = false;

export default async function CourseReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ q?: string; sort?: string; dir?: string; page?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const user = await requireRole(["TEACHER", "ADMIN"], `/teach/courses/${id}/reports`);
  const course = await db.course.findUnique({
    where: { id },
    select: { id: true, title: true, ownerId: true },
  });
  if (!course) {
    notFound();
  }
  if (user.role === "TEACHER" && course.ownerId !== user.id) {
    forbidden();
  }

  const q = query.q?.trim().slice(0, 80) ?? "";
  const sort = parseStudentSort(query.sort);
  const direction = parseSortDirection(query.dir);
  const requestedPage = Number(query.page);
  const page = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const report = await loadCourseReport(course.id, { query: q, sort, direction, page, now: new Date() });
  const pageCount = Math.max(1, Math.ceil(report.studentTotal / REPORT_PAGE_SIZE));
  const quizzes = report.quizzes.map((quiz) => ({ id: quiz.id, title: quiz.title }));
  const href = (next: { q?: string; sort?: StudentSort; dir?: string; page?: number }) => {
    const search = new URLSearchParams();
    const nextQuery = next.q ?? q;
    if (nextQuery) search.set("q", nextQuery);
    search.set("sort", next.sort ?? sort);
    search.set("dir", next.dir ?? direction);
    search.set("page", String(next.page ?? 1));
    return `/teach/courses/${course.id}/reports?${search}`;
  };
  const csv = new URLSearchParams();
  if (q) csv.set("q", q);
  csv.set("sort", sort);
  csv.set("dir", direction);

  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">Course report</p>
          <h1 className="text-3xl font-semibold tracking-tight">{course.title}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link href={`/teach/courses/${course.id}/builder`}>Builder</Link>
          </Button>
          <Button asChild>
            <a href={`/api/teach/courses/${course.id}/report.csv?${csv}`}>Download CSV</a>
          </Button>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Enrolled" value={String(report.enrolled)} />
        <Stat label="Completed" value={String(report.completed)} />
        <Stat label="Completion rate" value={formatPercent(report.completionRate)} />
        <Stat label="Average progress" value={formatPercent(report.averageProgress)} />
      </dl>

      <div className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Students</h2>
        <form className="flex flex-wrap items-end gap-2" method="get">
          <label className="flex flex-col gap-1 text-sm font-medium" htmlFor="student-search">
            Search
            <Input id="student-search" name="q" defaultValue={q} className="w-56" />
          </label>
          <input type="hidden" name="sort" value={sort} />
          <input type="hidden" name="dir" value={direction} />
          <Button type="submit" variant="outline">
            Search
          </Button>
        </form>
        <p className="text-sm text-muted-foreground">Active means a lesson or quiz in the last 30 days.</p>
        {report.studentTotal === 0 ? (
          <p>{q ? "No students match that search." : "No students are enrolled yet."}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <caption className="sr-only">Enrolled students</caption>
              <thead>
                <tr className="border-b text-left">
                  <SortHeader label="Name" column="name" sort={sort} direction={direction} href={href} />
                  <SortHeader label="Email" column="email" sort={sort} direction={direction} href={href} />
                  <SortHeader label="Enrolled" column="enrolled" sort={sort} direction={direction} href={href} />
                  <SortHeader label="Progress" column="progress" sort={sort} direction={direction} href={href} />
                  <SortHeader label="Last activity" column="activity" sort={sort} direction={direction} href={href} />
                  <SortHeader label="Status" column="status" sort={sort} direction={direction} href={href} />
                  <th className="py-2 font-medium">Extra attempts</th>
                </tr>
              </thead>
              <tbody>
                {report.students.map((student) => (
                  <tr key={student.enrollmentId} className="border-b align-top">
                    <td className="py-2 pr-3">{student.name}</td>
                    <td className="py-2 pr-3">{student.email}</td>
                    <td className="py-2 pr-3">
                      <LocalDate value={student.enrolledAt} />
                    </td>
                    <td className="py-2 pr-3">{student.progressPercent}%</td>
                    <td className="py-2 pr-3">
                      {student.lastActivityAt ? <LocalDate value={student.lastActivityAt} /> : "—"}
                    </td>
                    <td className="py-2 pr-3">{student.statusLabel}</td>
                    <td className="py-2">
                      <GrantAttempts enrollmentId={student.enrollmentId} quizzes={quizzes} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {pageCount > 1 ? (
          <div className="flex items-center gap-3 text-sm">
            {page > 1 ? (
              <Link className="underline" href={href({ page: page - 1 })}>
                Previous
              </Link>
            ) : null}
            <span>
              Page {Math.min(page, pageCount)} of {pageCount}
            </span>
            {page < pageCount ? (
              <Link className="underline" href={href({ page: page + 1 })}>
                Next
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Quiz results</h2>
        {report.quizzes.length === 0 ? (
          <p>This course has no quizzes yet.</p>
        ) : (
          <ul className="flex flex-col gap-4">
            {report.quizzes.map((quiz) => (
              <li key={quiz.id} className="rounded-lg border p-4">
                <h3 className="font-medium">{quiz.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {quiz.attempts} {quiz.attempts === 1 ? "attempt" : "attempts"} · Average score{" "}
                  {formatPercent(quiz.averageScore)} · Pass rate {formatPercent(quiz.passRate)}
                </p>
                {quiz.hardestQuestions.length > 0 ? (
                  <div className="mt-3">
                    <p className="text-sm font-medium">Most often answered wrong</p>
                    <ol className="mt-1 list-decimal pl-5 text-sm">
                      {quiz.hardestQuestions.map((question) => (
                        <li key={question.questionId}>
                          {question.text} ({question.wrong})
                        </li>
                      ))}
                    </ol>
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-muted-foreground">No wrong answers yet.</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Lesson drop-off</h2>
        <DropOffChart lessons={report.lessons} />
      </div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  const id = label.toLowerCase().replace(/[^a-z]+/g, "-");
  return (
    <div className="rounded-lg border p-3">
      <dt id={id} className="text-sm text-muted-foreground">
        {label}
      </dt>
      <dd aria-labelledby={id} className="text-2xl font-semibold">
        {value}
      </dd>
    </div>
  );
}

function SortHeader({
  label,
  column,
  sort,
  direction,
  href,
}: {
  label: string;
  column: StudentSort;
  sort: StudentSort;
  direction: "asc" | "desc";
  href: (next: { sort: StudentSort; dir: string; page: number }) => string;
}) {
  const nextDir = sort === column && direction === "asc" ? "desc" : "asc";
  return (
    <th className="py-2 pr-3 font-medium" aria-sort={sort === column ? (direction === "asc" ? "ascending" : "descending") : "none"}>
      <Link className="underline" href={href({ sort: column, dir: nextDir, page: 1 })}>
        {label}
      </Link>
    </th>
  );
}
