import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/guards";
import { csvRow, formatPercent, parseRangePreset, resolveDateRange } from "@/lib/domain/metrics";
import { loadAdminAnalytics, parseCourseSort } from "@/lib/reports/admin-analytics";
import { parseSortDirection } from "@/lib/reports/course-report";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to download this report." }, { status: 401 });
  }
  if (user.role !== "ADMIN") {
    return new NextResponse("Access denied", { status: 403 });
  }

  const url = new URL(request.url);
  const range = resolveDateRange(
    parseRangePreset(url.searchParams.get("range") ?? undefined),
    url.searchParams.get("from") ?? undefined,
    url.searchParams.get("to") ?? undefined,
    new Date(),
  );
  const analytics = await loadAdminAnalytics(
    range,
    parseCourseSort(url.searchParams.get("sort") ?? undefined),
    parseSortDirection(url.searchParams.get("dir") ?? undefined),
  );
  const lines = [
    csvRow(["Date range", range.label, range.from?.toISOString() ?? "", range.to?.toISOString() ?? ""]),
    csvRow(["Course", "Teacher", "Enrollments", "Completions", "Completion rate", "Average quiz score"]),
    ...analytics.courses.map((course) =>
      csvRow([
        course.title,
        course.teacher,
        course.enrollments,
        course.completions,
        formatPercent(course.completionRate),
        formatPercent(course.averageQuizScore),
      ]),
    ),
  ];
  return new NextResponse(`${lines.join("\r\n")}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": "attachment; filename=\"analytics.csv\"",
    },
  });
}
