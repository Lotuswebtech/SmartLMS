import { getCurrentUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { getObject } from "@/lib/storage";
import { isPrivateFileKey, isPublicFileKey } from "@/lib/storage/paths";

export async function GET(_request: Request, context: { params: Promise<{ key: string[] }> }) {
  const { key } = await context.params;
  const objectKey = key.map(decodeURIComponent).join("/");

  if (isPrivateFileKey(objectKey)) {
    const user = await getCurrentUser();
    if (!user) {
      return Response.json({ error: "Sign in to open this file." }, { status: 401 });
    }
    if (!(await canReadPrivateFile(user, objectKey))) {
      return Response.json({ error: "File not found." }, { status: 404 });
    }
  } else if (!isPublicFileKey(objectKey)) {
    return Response.json({ error: "File not found." }, { status: 404 });
  }

  const object = await getObject(objectKey);
  if (!object) {
    return Response.json({ error: "File not found." }, { status: 404 });
  }

  return new Response(new Uint8Array(object.body), {
    headers: {
      "Content-Type": object.contentType,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": isPublicFileKey(objectKey) ? "public, max-age=86400" : "private, no-store",
    },
  });
}

async function canReadPrivateFile(
  user: { id: string; role: "STUDENT" | "TEACHER" | "ADMIN" },
  key: string,
): Promise<boolean> {
  if (user.role === "ADMIN") {
    return true;
  }
  if (key.startsWith("certificates/")) {
    const certificate = await db.certificate.findFirst({
      where: { pdfKey: key, revokedAt: null },
      select: { enrollment: { select: { userId: true } } },
    });
    return certificate?.enrollment.userId === user.id;
  }
  if (!key.startsWith("pdfs/")) {
    return false;
  }
  if (user.role === "TEACHER") {
    return true;
  }
  const lessons = await db.lesson.findMany({
    where: { pdfKey: key },
    select: { module: { select: { courseId: true } } },
  });
  const courseIds = [...new Set(lessons.map((lesson) => lesson.module.courseId))];
  if (courseIds.length === 0) {
    return false;
  }
  const enrollment = await db.enrollment.findFirst({
    where: { userId: user.id, courseId: { in: courseIds }, leftAt: null },
    select: { id: true },
  });
  return enrollment !== null;
}
