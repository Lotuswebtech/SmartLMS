import { expect, test } from "@playwright/test";

test("home page loads", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /Learn something meaningful/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Browse courses/i }),
  ).toBeVisible();
});
