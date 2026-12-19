import { expect, test, type Page } from "@playwright/test";
import { db } from "../../lib/db";

const password = "ChangeMe123!";

test.beforeEach(({}, testInfo) => {
  testInfo.skip(testInfo.project.name !== "chromium", "Permission checks run in Chromium.");
});

test("a student cannot open teacher or admin pages or another student's certificate", async ({ page }) => {
  const stamp = Date.now();
  const other = await db.user.create({
    data: {
      name: "Other Student",
      email: `other-${stamp}@smartlms.test`,
      passwordHash: "not-used",
      role: "STUDENT",
      emailVerified: new Date(),
    },
    select: { id: true },
  });
  const course = await db.course.findUniqueOrThrow({
    where: { slug: "welcome-to-smartlms" },
    select: { id: true, title: true },
  });
  const enrollment = await db.enrollment.create({
    data: { userId: other.id, courseId: course.id, status: "COMPLETED", progressPercent: 100 },
    select: { id: true },
  });
  const code = `SL-PERM-${stamp.toString(36).toUpperCase()}`;
  await db.certificate.create({
    data: {
      code,
      enrollmentId: enrollment.id,
      studentName: "Other Student",
      courseTitle: course.title,
    },
  });

  try {
    await login(page, "student@smartlms.local");
    const teach = await page.goto("/teach/courses");
    expect(teach?.status()).toBe(403);
    await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();

    const admin = await page.goto("/admin/users");
    expect(admin?.status()).toBe(403);
    await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();

    const pdf = await page.goto(`/api/certificates/${code}/pdf`);
    expect(pdf?.status()).toBe(404);
  } finally {
    await db.certificate.deleteMany({ where: { enrollmentId: enrollment.id } });
    await db.enrollment.delete({ where: { id: enrollment.id } });
    await db.user.delete({ where: { id: other.id } });
  }
});

test("a teacher cannot open administration", async ({ page }) => {
  await login(page, "teacher@smartlms.local");
  const response = await page.goto("/admin/users");
  expect(response?.status()).toBe(403);
  await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();
});

async function login(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible({ timeout: 20_000 });
}
