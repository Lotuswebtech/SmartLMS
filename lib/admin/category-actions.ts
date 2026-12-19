"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { requireRole } from "@/lib/auth/guards";
import { logAudit } from "@/lib/audit";
import { db } from "@/lib/db";
import { categorySchema, reorderCategoriesSchema } from "@/lib/validation/settings";

export type ActionResult = { error?: string; id?: string };

export async function saveCategoryAction(input: unknown): Promise<ActionResult> {
  const actor = await requireRole(["ADMIN"], "/admin/categories");
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  }

  const data = {
    name: parsed.data.name,
    slug: parsed.data.slug,
    description: parsed.data.description,
  };

  try {
    if (parsed.data.id) {
      await db.category.update({ where: { id: parsed.data.id }, data });
      await logAudit({
        actorId: actor.id,
        action: "category.updated",
        objectType: "Category",
        objectId: parsed.data.id,
        metadata: { slug: data.slug },
      });
    } else {
      const last = await db.category.findFirst({ orderBy: { position: "desc" }, select: { position: true } });
      const created = await db.category.create({
        data: { ...data, position: (last?.position ?? -1) + 1 },
      });
      await logAudit({
        actorId: actor.id,
        action: "category.created",
        objectType: "Category",
        objectId: created.id,
        metadata: { slug: data.slug },
      });
      revalidatePath("/admin/categories");
      return { id: created.id };
    }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: "That address is already used." };
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return { error: "That category was not found." };
    }
    throw error;
  }

  revalidatePath("/admin/categories");
  return {};
}

export async function deleteCategoryAction(id: string): Promise<ActionResult> {
  const actor = await requireRole(["ADMIN"], "/admin/categories");
  const category = await db.category.findUnique({
    where: { id },
    select: { id: true, _count: { select: { courses: true } } },
  });
  if (!category) {
    return { error: "That category was not found." };
  }
  if (category._count.courses > 0) {
    const count = category._count.courses;
    return {
      error: `This category is used by ${count} ${count === 1 ? "course" : "courses"}.`,
    };
  }

  await db.category.delete({ where: { id } });
  await logAudit({
    actorId: actor.id,
    action: "category.deleted",
    objectType: "Category",
    objectId: id,
  });
  revalidatePath("/admin/categories");
  return {};
}

export async function reorderCategoriesAction(input: unknown): Promise<ActionResult> {
  const actor = await requireRole(["ADMIN"], "/admin/categories");
  const parsed = reorderCategoriesSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "The new order could not be saved." };
  }

  const existing = await db.category.findMany({ select: { id: true } });
  const known = new Set(existing.map((category) => category.id));
  if (parsed.data.ids.length !== existing.length || parsed.data.ids.some((id) => !known.has(id))) {
    return { error: "The new order could not be saved." };
  }

  await db.$transaction(
    parsed.data.ids.map((id, position) => db.category.update({ where: { id }, data: { position } })),
  );
  await logAudit({
    actorId: actor.id,
    action: "category.reordered",
    objectType: "Category",
    objectId: "all",
    metadata: { ids: parsed.data.ids },
  });
  revalidatePath("/admin/categories");
  return {};
}
