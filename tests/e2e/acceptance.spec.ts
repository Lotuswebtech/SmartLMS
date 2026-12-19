import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { hashToken } from "../../lib/auth/tokens";
import { db } from "../../lib/db";
import { deleteObject } from "../../lib/storage";

const password = "ChangeMe123!";
const teacherPassword = "InvitePass1";

test.beforeEach(({}, testInfo) => {
  testInfo.skip(testInfo.project.name !== "chromium", "The acceptance journey runs in Chromium.");
});

test("a teacher accepts an invite, submits a course, and an admin publishes it", async ({ page }) => {
  test.setTimeout(180_000);
  const stamp = Date.now();
  const email = `invite-${stamp}@smartlms.test`;
  const title = `Acceptance course ${stamp}`;
  const rawToken = `invite-token-${stamp}`;
  const admin = await db.user.findUniqueOrThrow({
    where: { email: "admin@smartlms.local" },
    select: { id: true },
  });
  await db.invitation.create({
    data: {
      email,
      name: "Invited Teacher",
      tokenHash: hashToken(rawToken),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      invitedById: admin.id,
    },
  });

  const dir = await mkdtemp(path.join(tmpdir(), "smartlms-accept-"));
  const cover = path.join(dir, "cover.jpg");
  await writeFile(cover, Buffer.from([0xff, 0xd8, 0xff, 0xd9]));

  try {
    await page.goto(`/accept-invite/${rawToken}`);
    await page.getByLabel("Full name").fill("Invited Teacher");
    await page.getByLabel("Password", { exact: true }).fill(teacherPassword);
    await page.getByLabel("Confirm password").fill(teacherPassword);
    await page.getByRole("button", { name: "Create teacher account" }).click();
    await expect(page.getByRole("heading", { name: "Your courses" })).toBeVisible({ timeout: 20_000 });

    await page.goto("/teach/courses/new");
    await page.getByLabel("Title").fill(title);
    await page.getByLabel("Summary").fill("A course created to prove the review path.");
    const uploaded = page.waitForResponse((response) => response.url().includes("/api/uploads") && response.ok());
    await page.getByLabel("Cover image").setInputFiles(cover);
    await uploaded;
    await page.getByRole("button", { name: "Create course" }).click();
    await expect(page.getByRole("heading", { name: title })).toBeVisible({ timeout: 20_000 });

    await page.getByRole("button", { name: "Add module" }).click();
    await expect(page.getByRole("button", { name: "New module", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Add Video" }).click();
    await page.getByRole("button", { name: "Add Reading" }).click();
    await page.getByRole("button", { name: "Add PDF" }).click();
    await page.getByRole("button", { name: "Add Quiz" }).click();
    await page.getByRole("button", { name: "New video · Video" }).click();
    await page.getByLabel("Video address").fill("https://youtu.be/abcdefghijk");
    await page.getByLabel("Video address").blur();
    await page.getByRole("button", { name: "New quiz · Quiz" }).click();
    await page.getByRole("button", { name: "Add question" }).click();
    await expect(page.getByLabel("Question")).toBeVisible();

    const preview = page.getByRole("link", { name: "Preview as student" });
    await expect(preview).toHaveAttribute("href", /preview=1/);
    await page.getByRole("button", { name: "Submit for review" }).click();
    await expect(page.getByText("This course is in review.")).toBeVisible({ timeout: 20_000 });

    const course = await db.course.findFirstOrThrow({
      where: { title },
      select: { id: true, slug: true },
    });

    await page.getByRole("button", { name: "Log out" }).click();
    await login(page, "admin@smartlms.local");
    await page.goto(`/admin/review/${course.id}`);
    await page.getByLabel("Request changes").fill("Please add one more example.");
    await page.getByRole("button", { name: "Send comment" }).click();
    await expect(page.getByText("Changes requested")).toBeVisible({ timeout: 20_000 });

    await page.getByRole("button", { name: "Log out" }).click();
    await login(page, email, teacherPassword);
    await page.goto(`/teach/courses/${course.id}/builder`);
    await expect(page.getByText("Please add one more example.")).toBeVisible();
    await page.getByRole("button", { name: "Submit for review" }).click();
    await expect(page.getByText("This course is in review.")).toBeVisible({ timeout: 20_000 });

    await page.getByRole("button", { name: "Log out" }).click();
    await login(page, "admin@smartlms.local");
    await page.goto(`/admin/review/${course.id}`);
    await page.getByRole("button", { name: "Publish", exact: true }).click();
    await expect(page.getByText("Published", { exact: true })).toBeVisible({ timeout: 20_000 });

    await page.goto("/courses");
    await expect(page.getByRole("link", { name: title })).toBeVisible();
  } finally {
    await rm(dir, { recursive: true, force: true });
    const course = await db.course.findFirst({
      where: { title },
      select: {
        id: true,
        coverImageKey: true,
        modules: { select: { lessons: { select: { pdfKey: true } } } },
      },
    });
    if (course) {
      const keys = [
        course.coverImageKey,
        ...course.modules.flatMap((courseModule) => courseModule.lessons.map((lesson) => lesson.pdfKey)),
      ].filter((key): key is string => Boolean(key));
      await db.auditEvent.deleteMany({ where: { objectId: course.id } });
      await db.course.delete({ where: { id: course.id } });
      await Promise.all(keys.map((key) => deleteObject(key).catch(() => undefined)));
    }
    const teacher = await db.user.findUnique({ where: { email }, select: { id: true } });
    if (teacher) {
      await db.auditEvent.deleteMany({ where: { actorId: teacher.id } });
      await db.user.delete({ where: { id: teacher.id } });
    }
    await db.invitation.deleteMany({ where: { email } });
  }
});

async function login(page: Page, email: string, secret = password) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(secret);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible({ timeout: 20_000 });
}
