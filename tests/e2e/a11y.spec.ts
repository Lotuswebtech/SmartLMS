import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const password = "ChangeMe123!";

test.beforeEach(({}, testInfo) => {
  testInfo.skip(testInfo.project.name !== "chromium", "Accessibility scans run in Chromium.");
});

test("public pages have no serious accessibility violations", async ({ page }) => {
  test.setTimeout(120_000);
  await expectClean(page, "/");
  await expectClean(page, "/courses");
  await expectClean(page, "/courses/welcome-to-smartlms");
  await expectClean(page, "/signup");
  await expectClean(page, "/login");
});

test("signed-in learning pages have no serious accessibility violations", async ({ page }) => {
  test.setTimeout(180_000);
  await login(page, "student@smartlms.local");
  await expectClean(page, "/dashboard");
  await expectClean(page, "/certificates");

  await login(page, "teacher@smartlms.local");
  for (const lessonId of ["seed_lesson_video", "seed_lesson_reading", "seed_lesson_pdf"]) {
    await expectClean(page, `/learn/welcome-to-smartlms/${lessonId}?preview=1`);
  }
  await expectClean(page, "/learn/welcome-to-smartlms/quiz/seed_lesson_quiz?preview=1");
});

test("the course builder and admin users page have no serious accessibility violations", async ({ page }) => {
  test.setTimeout(180_000);
  await login(page, "teacher@smartlms.local");
  await expectClean(page, "/teach/courses/seed_course_welcome/builder");

  await login(page, "admin@smartlms.local");
  await expectClean(page, "/admin/users");
});

test("a lesson and a quiz can be operated from the keyboard", async ({ page }) => {
  test.setTimeout(120_000);
  await login(page, "teacher@smartlms.local");
  await page.goto("/learn/welcome-to-smartlms/seed_lesson_reading?preview=1");
  const next = page.getByRole("button", { name: "Next", exact: true });
  await expect(next).toBeVisible({ timeout: 20_000 });
  await next.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  await page.goto("/learn/welcome-to-smartlms/quiz/seed_lesson_quiz?preview=1");
  const choice = page.getByRole("radio").first();
  await choice.focus();
  await page.keyboard.press("Space");
  await expect(choice).toBeChecked();
});

async function expectClean(page: Page, path: string) {
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible({ timeout: 20_000 });
  await expectNoSerious(page);
}

async function expectNoSerious(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter((violation) => violation.impact === "serious" || violation.impact === "critical");
  expect(serious, JSON.stringify(serious.map((violation) => ({ id: violation.id, help: violation.help, nodes: violation.nodes.slice(0, 2) })), null, 2)).toEqual([]);
}

async function login(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible({ timeout: 20_000 });
}
