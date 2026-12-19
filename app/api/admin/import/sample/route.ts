import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/guards";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to download the sample." }, { status: 401 });
  }
  if (user.role !== "ADMIN") {
    return new NextResponse("Access denied", { status: 403 });
  }

  const file = await readFile(path.join(process.cwd(), "docs", "sample-course.json"));
  return new NextResponse(file, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": "attachment; filename=\"sample-course.json\"",
    },
  });
}
