import { expect, test, type Page } from "@playwright/test";
import { db } from "../../lib/db";

const password = "ChangeMe123!";

test("a teacher cannot open another owner's course report", async ({ page }) => {
  const admin = await db.user.findUniqueOrThrow({
    where: { email: "admin@smartlms.local" },
    select: { id: true },
  });
  const category = await db.category.findFirstOrThrow({ select: { id: true } });
  const course = await db.course.create({
    data: {
      title: "Admin only report",
      slug: `admin-only-${Date.now()}`,
      summary: "Owned by the administrator.",
      description: "<p>Hidden from the sample teacher.</p>",
      learningOutcomes: [],
      priceCents: 0,
      status: "DRAFT",
      categoryId: category.id,
      ownerId: admin.id,
    },
    select: { id: true },
  });

  try {
    await login(page, "teacher@smartlms.local");
    const response = await page.goto(`/teach/courses/${course.id}/reports`);
    expect(response?.status()).toBe(403);
    await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();
  } finally {
    await db.course.delete({ where: { id: course.id } });
  }
});

test("40 enrollments and 10 completions show 25% and the admin CSV matches", async ({ page }) => {
  test.setTimeout(90_000);
  const prefix = `report-${Date.now()}`;
  const title = `Report cohort ${prefix}`;
  const teacher = await db.user.findUniqueOrThrow({
    where: { email: "teacher@smartlms.local" },
    select: { id: true },
  });
  const category = await db.category.findFirstOrThrow({ select: { id: true } });
  const course = await db.course.create({
    data: {
      title,
      slug: prefix,
      summary: "A course used to check the completion rate.",
      description: "<p>Report test</p>",
      learningOutcomes: [],
      priceCents: 0,
      status: "PUBLISHED",
      publishedAt: new Date(),
      categoryId: category.id,
      ownerId: teacher.id,
    },
    select: { id: true },
  });

  try {
    await db.user.createMany({
      data: Array.from({ length: 40 }, (_, index) => ({
        name: `Report Student ${index}`,
        email: `${prefix}-${String(index).padStart(2, "0")}@smartlms.test`,
        passwordHash: "not-used",
        role: "STUDENT" as const,
        emailVerified: new Date(),
      })),
    });
    const users = await db.user.findMany({
      where: { email: { startsWith: `${prefix}-` } },
      select: { id: true },
      orderBy: { email: "asc" },
    });
    const completedAt = new Date();
    await db.enrollment.createMany({
      data: users.map((user, index) => ({
        userId: user.id,
        courseId: course.id,
        status: index < 10 ? ("COMPLETED" as const) : ("ACTIVE" as const),
        progressPercent: index < 10 ? 100 : 0,
        completedAt: index < 10 ? completedAt : null,
      })),
    });

    await login(page, "teacher@smartlms.local");
    await page.goto(`/teach/courses/${course.id}/reports`);
    await expect(page.getByRole("heading", { name: title })).toBeVisible({ timeout: 20_000 });
    await expect(page.locator("#completion-rate + dd")).toHaveText("25%", { timeout: 20_000 });
    await expect(page.locator("#enrolled + dd")).toHaveText("40");
    await expect(page.locator("#completed + dd")).toHaveText("10");

    await page.getByRole("button", { name: "Log out" }).click();
    await login(page, "admin@smartlms.local");
    await page.goto("/admin/analytics?range=30d");
    const row = page.getByRole("row", { name: new RegExp(title) });
    await expect(row).toContainText("40");
    await expect(row).toContainText("10");
    await expect(row).toContainText("25%");

    const csvResponse = await page.request.get("/api/admin/analytics.csv?range=30d");
    expect(csvResponse.status()).toBe(200);
    const csv = await csvResponse.text();
    const [header, columns, ...body] = csv.trim().split(/\r?\n/);
    expect(header).toContain("Last 30 days");
    expect(columns).toBe("Course,Teacher,Enrollments,Completions,Completion rate,Average quiz score");
    const courseLine = body.find((line) => line.startsWith(`${title},`));
    expect(courseLine).toBe(`${title},Sample Teacher,40,10,25%,—`);
  } finally {
    await db.quizAttempt.deleteMany({ where: { enrollment: { courseId: course.id } } });
    await db.extraAttemptGrant.deleteMany({ where: { enrollment: { courseId: course.id } } });
    await db.certificate.deleteMany({ where: { enrollment: { courseId: course.id } } });
    await db.enrollment.deleteMany({ where: { courseId: course.id } });
    await db.course.delete({ where: { id: course.id } });
    await db.user.deleteMany({ where: { email: { startsWith: `${prefix}-` } } });
  }
});

async function login(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible({ timeout: 20_000 });
}
