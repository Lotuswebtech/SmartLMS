import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { db } from "../../lib/db";
import { deleteObject } from "../../lib/storage";

const studentEmail = "student@smartlms.local";
const password = "ChangeMe123!";

test("completing 75% and the required quiz downloads a certificate the check page can verify", async ({ page }) => {
  test.setTimeout(90_000);
  await resetWelcomeEnrollment();

  try {
    const questions = await db.question.findMany({
      where: { quizId: "seed_quiz_check" },
      orderBy: { position: "asc" },
      select: { options: true, correctOptionId: true },
    });
    const answers = questions.map((question) => {
      const options = question.options as Array<{ id: string; text: string }>;
      const match = options.find((option) => option.id === question.correctOptionId);
      if (!match) {
        throw new Error("Seed quiz is missing a correct option.");
      }
      return match.text;
    });

    await page.goto("/login");
    await page.getByLabel("Email").fill(studentEmail);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible({ timeout: 20_000 });

    await page.goto("/courses/welcome-to-smartlms/enroll");
    await expect(page.getByRole("heading", { name: "Welcome video" })).toBeVisible({ timeout: 20_000 });

    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByRole("heading", { name: "How a course works" })).toBeVisible({ timeout: 20_000 });
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Sample handout (placeholder)" })).toBeVisible({ timeout: 20_000 });
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Who does what" })).toBeVisible({ timeout: 20_000 });
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Before the quiz" })).toBeVisible({ timeout: 20_000 });
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Check your understanding" })).toBeVisible({ timeout: 20_000 });

    for (const answer of answers) {
      await page.getByRole("radio", { name: answer, exact: true }).check();
    }
    await page.getByRole("button", { name: "Submit" }).click();
    await expect(page.getByRole("heading", { name: "You've earned your certificate!" })).toBeVisible({
      timeout: 20_000,
    });
    await expect(page.getByText("The remaining lessons are still available.")).toBeVisible();

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("link", { name: "Download" }).click();
    const download = await downloadPromise;
    const filePath = path.join(os.tmpdir(), `smartlms-${Date.now()}.pdf`);
    await download.saveAs(filePath);
    const bytes = fs.readFileSync(filePath);
    expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
    fs.unlinkSync(filePath);

    const enrollment = await db.enrollment.findFirstOrThrow({
      where: { user: { email: studentEmail }, course: { slug: "welcome-to-smartlms" }, leftAt: null },
      select: { status: true, progressPercent: true, certificate: { select: { code: true } } },
    });
    expect(enrollment.status).toBe("COMPLETED");
    expect(enrollment.progressPercent).toBeGreaterThanOrEqual(75);
    const code = enrollment.certificate?.code ?? "";
    expect(code).toMatch(/^SL-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);

    await page.context().clearCookies();
    await page.goto(`/certificates/check?code=${code}`);
    await expect(page.getByText("Sample Student")).toBeVisible();
    await expect(page.getByText("Welcome to SmartLMS")).toBeVisible();
    await expect(page.getByText("No certificate found")).toHaveCount(0);
    expect(
      await db.certificate.count({
        where: { enrollment: { user: { email: studentEmail }, course: { slug: "welcome-to-smartlms" } } },
      }),
    ).toBe(1);
  } finally {
    await resetWelcomeEnrollment();
  }
});

async function resetWelcomeEnrollment() {
  const enrollment = await db.enrollment.findFirst({
    where: { user: { email: studentEmail }, course: { slug: "welcome-to-smartlms" } },
    select: { id: true, certificate: { select: { pdfKey: true } } },
  });
  if (!enrollment) {
    return;
  }
  if (enrollment.certificate?.pdfKey) {
    await deleteObject(enrollment.certificate.pdfKey).catch(() => undefined);
  }
  await db.quizAttempt.deleteMany({ where: { enrollmentId: enrollment.id } });
  await db.extraAttemptGrant.deleteMany({ where: { enrollmentId: enrollment.id } });
  await db.certificate.deleteMany({ where: { enrollmentId: enrollment.id } });
  await db.enrollment.delete({ where: { id: enrollment.id } });
}
