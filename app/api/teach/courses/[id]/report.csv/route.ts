import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { csvRow } from "@/lib/domain/metrics";
import { loadCourseStudentsForExport, parseSortDirection, parseStudentSort } from "@/lib/reports/course-report";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to download this report." }, { status: 401 });
  }
  if (user.role !== "TEACHER" && user.role !== "ADMIN") {
    return new NextResponse("Access denied", { status: 403 });
  }
  const course = await db.course.findUnique({
    where: { id },
    select: { id: true, title: true, ownerId: true },
  });
  if (!course) {
    return new NextResponse("No course found", { status: 404 });
  }
  if (user.role === "TEACHER" && course.ownerId !== user.id) {
    return new NextResponse("Access denied", { status: 403 });
  }

  const url = new URL(request.url);
  const students = await loadCourseStudentsForExport(course.id, {
    query: url.searchParams.get("q") ?? "",
    sort: parseStudentSort(url.searchParams.get("sort") ?? undefined),
    direction: parseSortDirection(url.searchParams.get("dir") ?? undefined),
    now: new Date(),
  });
  const lines = [
    csvRow(["Name", "Email", "Enrolled", "Progress", "Last activity", "Status"]),
    ...students.map((student) =>
      csvRow([
        student.name,
        student.email,
        student.enrolledAt,
        `${student.progressPercent}%`,
        student.lastActivityAt ?? "",
        student.statusLabel,
      ]),
    ),
  ];
  return new NextResponse(`${lines.join("\r\n")}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${course.id}-students.csv"`,
    },
  });
}
