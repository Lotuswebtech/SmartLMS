import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { db } from "../../lib/db";
import { deleteObject } from "../../lib/storage";

const password = "ChangeMe123!";
const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xd9]);
const pdf = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]);

test("a valid course JSON imports as a draft and a broken lesson saves nothing", async ({ page }) => {
  test.setTimeout(90_000);
  const stamp = Date.now();
  const title = `Import sample ${stamp}`;
  const brokenTitle = `Import broken ${stamp}`;
  const dir = await mkdtemp(path.join(tmpdir(), "smartlms-import-"));
  const cover = path.join(dir, "intro-music-cover.jpg");
  const notation = path.join(dir, "notation.pdf");
  const samplePath = path.join(dir, "course.json");
  const brokenPath = path.join(dir, "broken.json");
  const sample = JSON.parse(await readSample()) as { course: { title: string }; modules: Array<{ lessons: Array<{ videoUrl?: string }> }> };
  sample.course.title = title;
  const broken = structuredClone(sample);
  broken.course.title = brokenTitle;
  broken.modules[0].lessons[0].videoUrl = "";
  await writeFile(cover, jpeg);
  await writeFile(notation, pdf);
  await writeFile(samplePath, JSON.stringify(sample));
  await writeFile(brokenPath, JSON.stringify(broken));

  try {
    await login(page, "admin@smartlms.local");
    await page.goto("/admin/import");
    await expect(page.getByRole("heading", { name: "Import a course" })).toBeVisible();
    await page.getByLabel("Owning teacher").selectOption({ label: "Sample Teacher (teacher@smartlms.local)" });

    await page.getByLabel("Course JSON").setInputFiles(brokenPath);
    await page.getByLabel("Images and PDFs").setInputFiles([cover, notation]);
    await page.getByRole("button", { name: "Check files" }).click();
    await expect(page.getByText("modules[0].lessons[0].videoUrl")).toBeVisible();
    await expect(page.getByText("Nothing was saved.")).toBeVisible();
    expect(await db.course.count({ where: { title: brokenTitle } })).toBe(0);

    await page.getByLabel("Course JSON").setInputFiles(samplePath);
    await page.getByRole("button", { name: "Check files" }).click();
    await expect(page.getByRole("heading", { name: "Ready to import" })).toBeVisible();
    await expect(page.getByText("Welcome (Video)")).toBeVisible();
    await page.getByRole("button", { name: "Import course" }).click();
    await expect(page.getByRole("link", { name: "Open the course builder" })).toBeVisible({ timeout: 20_000 });
    await page.getByRole("link", { name: "Open the course builder" }).click();
    await expect(page.getByRole("heading", { name: title })).toBeVisible({ timeout: 20_000 });
  } finally {
    await removeCourse(title);
    await removeCourse(brokenTitle);
    await rm(dir, { recursive: true, force: true });
  }
});

async function readSample(): Promise<string> {
  const { readFile } = await import("node:fs/promises");
  return readFile(path.join(process.cwd(), "docs", "sample-course.json"), "utf8");
}

async function removeCourse(title: string) {
  const courses = await db.course.findMany({
    where: { title },
    select: {
      id: true,
      coverImageKey: true,
      modules: { select: { lessons: { select: { pdfKey: true } } } },
    },
  });
  for (const course of courses) {
    const keys = [
      course.coverImageKey,
      ...course.modules.flatMap((courseModule) => courseModule.lessons.map((lesson) => lesson.pdfKey)),
    ].filter((key): key is string => Boolean(key));
    await db.auditEvent.deleteMany({ where: { objectId: course.id } });
    await db.course.delete({ where: { id: course.id } });
    await Promise.all(keys.map((key) => deleteObject(key)));
  }
}

async function login(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible({ timeout: 20_000 });
}
