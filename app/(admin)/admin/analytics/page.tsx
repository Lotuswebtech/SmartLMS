import Link from "next/link";
import { WeeklyChart } from "@/components/reports/weekly-chart";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatPercent, parseRangePreset, resolveDateRange, type RangePreset } from "@/lib/domain/metrics";
import { loadAdminAnalytics, parseCourseSort, type CourseSort } from "@/lib/reports/admin-analytics";
import { parseSortDirection } from "@/lib/reports/course-report";

export const instant = false;

const presets: Array<{ id: RangePreset; label: string }> = [
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
  { id: "90d", label: "Last 90 days" },
  { id: "all", label: "All time" },
];

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; from?: string; to?: string; sort?: string; dir?: string }>;
}) {
  const query = await searchParams;
  const preset = parseRangePreset(query.range);
  const range = resolveDateRange(preset, query.from, query.to, new Date());
  const sort = parseCourseSort(query.sort);
  const direction = parseSortDirection(query.dir);
  const analytics = await loadAdminAnalytics(range, sort, direction);
  const base = rangeParams(range.preset, query.from, query.to);
  const csv = new URLSearchParams(base);
  csv.set("sort", sort);
  csv.set("dir", direction);
  const href = (next: { sort?: CourseSort; dir?: string }) => {
    const search = new URLSearchParams(base);
    search.set("sort", next.sort ?? sort);
    search.set("dir", next.dir ?? direction);
    return `/admin/analytics?${search}`;
  };

  return (
    <section className="flex flex-col gap-8 px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Analytics</h1>
          <p className="text-sm text-muted-foreground">{range.label}</p>
        </div>
        <Button asChild>
          <a href={`/api/admin/analytics.csv?${csv}`}>Download CSV</a>
        </Button>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          {presets.map((item) => (
            <Button key={item.id} variant={range.preset === item.id ? "default" : "outline"} size="sm" asChild>
              <Link href={`/admin/analytics?range=${item.id}`} aria-current={range.preset === item.id ? "page" : undefined}>
                {item.label}
              </Link>
            </Button>
          ))}
        </div>
        <form className="flex flex-wrap items-end gap-2" method="get">
          <input type="hidden" name="range" value="custom" />
          <label className="flex flex-col gap-1 text-sm font-medium" htmlFor="analytics-from">
            From
            <Input id="analytics-from" name="from" type="date" defaultValue={query.from ?? ""} required />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium" htmlFor="analytics-to">
            To
            <Input id="analytics-to" name="to" type="date" defaultValue={query.to ?? ""} required />
          </label>
          <Button type="submit" variant="outline">
            Custom range
          </Button>
        </form>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="Students" value={String(analytics.headline.students)} />
        <Stat label="Teachers" value={String(analytics.headline.teachers)} />
        <Stat label="Published courses" value={String(analytics.headline.publishedCourses)} />
        <Stat label="Enrollments" value={String(analytics.headline.enrollments)} />
        <Stat label="Completions" value={String(analytics.headline.completions)} />
        <Stat label="Certificates issued" value={String(analytics.headline.certificates)} />
      </dl>

      <div className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Weekly signups and enrollments</h2>
        <WeeklyChart points={analytics.weeks} />
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Courses</h2>
        {analytics.courses.length === 0 ? (
          <p>No courses yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <caption className="sr-only">Course results for {range.label}</caption>
              <thead>
                <tr className="border-b text-left">
                  <SortHeader label="Course" column="course" sort={sort} direction={direction} href={href} />
                  <SortHeader label="Teacher" column="teacher" sort={sort} direction={direction} href={href} />
                  <SortHeader label="Enrollments" column="enrollments" sort={sort} direction={direction} href={href} />
                  <SortHeader label="Completions" column="completions" sort={sort} direction={direction} href={href} />
                  <SortHeader label="Completion rate" column="rate" sort={sort} direction={direction} href={href} />
                  <SortHeader label="Average quiz score" column="score" sort={sort} direction={direction} href={href} />
                </tr>
              </thead>
              <tbody>
                {analytics.courses.map((course) => (
                  <tr key={course.id} className="border-b">
                    <td className="py-2 pr-3">{course.title}</td>
                    <td className="py-2 pr-3">{course.teacher}</td>
                    <td className="py-2 pr-3">{course.enrollments}</td>
                    <td className="py-2 pr-3">{course.completions}</td>
                    <td className="py-2 pr-3">{formatPercent(course.completionRate)}</td>
                    <td className="py-2">{formatPercent(course.averageQuizScore)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

function rangeParams(preset: RangePreset, from: string | undefined, to: string | undefined): Record<string, string> {
  const params: Record<string, string> = { range: preset };
  if (preset === "custom" && from && to) {
    params.from = from;
    params.to = to;
  }
  return params;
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
  column: CourseSort;
  sort: CourseSort;
  direction: "asc" | "desc";
  href: (next: { sort: CourseSort; dir: string }) => string;
}) {
  const nextDir = sort === column && direction === "asc" ? "desc" : "asc";
  return (
    <th className="py-2 pr-3 font-medium" aria-sort={sort === column ? (direction === "asc" ? "ascending" : "descending") : "none"}>
      <Link className="underline" href={href({ sort: column, dir: nextDir })}>
        {label}
      </Link>
    </th>
  );
}
