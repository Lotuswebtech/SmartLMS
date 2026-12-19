import { expect, test } from "@playwright/test";

test("sign up, log out, log in, and stay out of staff pages", async ({ page }) => {
  const email = `e2e-${Date.now()}@smartlms.test`;
  const password = "Testpass1";

  await page.goto("/signup");
  await page.getByLabel("Full name").fill("E2E Student");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("checkbox", { name: "I accept the terms and privacy policy" }).check();
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await expect(page.getByText("Verify your email before you enroll in a course.")).toBeVisible();

  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page.getByRole("heading", { name: "Learn something meaningful — free" })).toBeVisible();

  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login\?next=/);

  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in" }).click();

  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();

  await page.goto("/teach");
  await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();
});

test("forgot password does not reveal whether the email exists", async ({ page }) => {
  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill("nobody@smartlms.test");
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText("If an account exists, we've emailed a link.")).toBeVisible();
});
