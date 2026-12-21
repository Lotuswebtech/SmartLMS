import { hash } from "bcryptjs";
import { PrismaClient, type Prisma } from "@prisma/client";
import { settingDefaults } from "../lib/settings-data";
import { DEMO_PASSWORD } from "./demo-course-data";
import { upsertDemoCourse } from "./seed-demo-course";

const db = new PrismaClient();

async function main() {
  console.warn(
    "WARNING: Seed accounts use the password ChangeMe123!. Change the admin password before any shared use.",
  );

  const passwordHash = await hash(DEMO_PASSWORD, 12);

  const admin = await db.user.upsert({
    where: { email: "admin@smartlms.local" },
    create: {
      email: "admin@smartlms.local",
      name: "SmartLMS Admin",
      passwordHash,
      role: "ADMIN",
      emailVerified: new Date(),
    },
    update: {
      name: "SmartLMS Admin",
      passwordHash,
      role: "ADMIN",
      status: "ACTIVE",
    },
  });

  await db.user.upsert({
    where: { email: "student@smartlms.local" },
    create: {
      email: "student@smartlms.local",
      name: "Sample Student",
      passwordHash,
      role: "STUDENT",
      emailVerified: new Date(),
    },
    update: {
      name: "Sample Student",
      passwordHash,
      role: "STUDENT",
      status: "ACTIVE",
    },
  });

  for (const [key, value] of Object.entries(settingDefaults)) {
    await db.setting.upsert({
      where: { key },
      create: { key, value: value as Prisma.InputJsonValue },
      update: { value: value as Prisma.InputJsonValue },
    });
  }

  await upsertDemoCourse(db);

  const [users, categoriesCount] = await Promise.all([db.user.count(), db.category.count()]);
  console.log(`Seed complete. Users: ${users}. Categories: ${categoriesCount}. Admin id: ${admin.id}.`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
