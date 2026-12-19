import { expect, test } from "@playwright/test";
import { db } from "../../lib/db";

test("visitor searches, signs up, and enrolls in the first lesson", async ({ page }) => {
  test.setTimeout(60_000);
  const email = `catalog-${Date.now()}@smartlms.test`;
  const password = "Testpass1";

  await page.goto("/courses");
  await page.getByLabel("Search").fill("Welcome");
  await page.getByRole("button", { name: "Search" }).click();
  await page.getByRole("link", { name: /Welcome to SmartLMS/ }).click();
  await expect(page.getByRole("heading", { name: "Welcome to SmartLMS" })).toBeVisible();
  await page.getByRole("link", { name: "Enroll for free" }).click();
  await expect(page).toHaveURL(/\/signup\?next=/);

  await page.getByLabel("Full name").fill("Catalog Student");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("checkbox", { name: "I accept the terms and privacy policy" }).check();
  await page.getByRole("button", { name: "Create account" }).click();

  try {
    await expect(page.getByRole("heading", { name: "Please verify your email to enroll" })).toBeVisible({
      timeout: 20_000,
    });
    await db.user.update({ where: { email }, data: { emailVerified: new Date() } });
    await page.goto("/courses/welcome-to-smartlms/enroll");
    await expect(page.getByRole("heading", { name: "Welcome video" })).toBeVisible({ timeout: 20_000 });

    const enrollment = await db.enrollment.findFirst({
      where: { user: { email }, course: { slug: "welcome-to-smartlms" }, leftAt: null },
      select: { id: true },
    });
    expect(enrollment).not.toBeNull();
  } finally {
    const user = await db.user.findUnique({ where: { email }, select: { id: true } });
    if (user) {
      await db.enrollment.deleteMany({ where: { userId: user.id } });
      await db.user.delete({ where: { id: user.id } });
    }
  }
});

test("an unpublished course address returns 404", async ({ page }) => {
  const teacher = await db.user.findUniqueOrThrow({
    where: { email: "teacher@smartlms.local" },
    select: { id: true },
  });
  const category = await db.category.findFirstOrThrow({ select: { id: true } });
  const slug = `hidden-${Date.now()}`;
  const course = await db.course.create({
    data: {
      title: "Hidden course",
      slug,
      summary: "This course stays out of the catalog.",
      description: "<p>Hidden</p>",
      learningOutcomes: [],
      status: "UNPUBLISHED",
      priceCents: 0,
      categoryId: category.id,
      ownerId: teacher.id,
    },
    select: { id: true },
  });

  try {
    const response = await page.goto(`/courses/${slug}`);
    expect(response?.status()).toBe(404);
    await page.goto("/courses?q=Hidden%20course");
    await expect(page.getByText("No courses found")).toBeVisible();
  } finally {
    await db.course.delete({ where: { id: course.id } });
  }
});
