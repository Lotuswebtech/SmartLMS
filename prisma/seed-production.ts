import { hash } from "bcryptjs";
import { PrismaClient, type Prisma } from "@prisma/client";
import { passwordError } from "../lib/auth/password";
import { settingDefaults } from "../lib/settings-data";

const db = new PrismaClient();

const categories = [
  { slug: "culture", name: "Culture", description: "Traditions, arts, and everyday practice.", position: 0 },
  { slug: "history", name: "History", description: "People, places, and events.", position: 1 },
  { slug: "language", name: "Language", description: "Reading and language study.", position: 2 },
];

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase() ?? "";
  const password = process.env.ADMIN_PASSWORD ?? "";
  const name = process.env.ADMIN_NAME?.trim() || "SmartLMS Admin";

  if (!email || !email.includes("@")) {
    throw new Error("ADMIN_EMAIL is required.");
  }
  const passwordProblem = passwordError(password);
  if (passwordProblem) {
    throw new Error(`ADMIN_PASSWORD: ${passwordProblem}`);
  }

  const existing = await db.user.findUnique({
    where: { email },
    select: { id: true, role: true },
  });
  if (existing && existing.role !== "ADMIN") {
    throw new Error("That email already belongs to a non-admin account.");
  }

  if (!existing) {
    await db.user.create({
      data: {
        email,
        name,
        passwordHash: await hash(password, 12),
        role: "ADMIN",
        status: "ACTIVE",
        emailVerified: new Date(),
      },
    });
    console.log(`Created admin ${email}.`);
  } else {
    console.log(`Admin ${email} already exists. Password was left unchanged.`);
  }

  for (const category of categories) {
    await db.category.upsert({
      where: { slug: category.slug },
      create: category,
      update: {},
    });
  }

  for (const [key, value] of Object.entries(settingDefaults)) {
    await db.setting.upsert({
      where: { key },
      create: { key, value: value as Prisma.InputJsonValue },
      update: {},
    });
  }

  console.log("Production seed complete. No demo teacher, student, or sample course was created.");
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
