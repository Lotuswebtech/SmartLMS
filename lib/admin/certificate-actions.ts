"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { logAudit } from "@/lib/audit";
import { requireRole } from "@/lib/auth/guards";
import { storeCertificatePdf } from "@/lib/certificates/store";
import { db } from "@/lib/db";

const revokeSchema = z.object({
  code: z.string().trim().min(1),
  reason: z.string().trim().min(1, "Enter a reason.").max(500),
});

const reissueSchema = z.object({
  code: z.string().trim().min(1),
});

export type CertificateActionResult = { error?: string; message?: string };

export async function revokeCertificateAction(input: unknown): Promise<CertificateActionResult> {
  const actor = await requireRole(["ADMIN"], "/admin/certificates");
  const parsed = revokeSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  }
  const code = parsed.data.code.toUpperCase();
  const certificate = await db.certificate.findUnique({
    where: { code },
    select: { id: true, revokedAt: true },
  });
  if (!certificate) {
    return { error: "No certificate found" };
  }
  if (certificate.revokedAt) {
    return { error: "This certificate has been revoked" };
  }
  await db.certificate.update({ where: { id: certificate.id }, data: { revokedAt: new Date() } });
  await logAudit({
    actorId: actor.id,
    action: "certificate.revoke",
    objectType: "Certificate",
    objectId: certificate.id,
    metadata: { code, reason: parsed.data.reason },
  });
  revalidatePath("/admin/certificates");
  revalidatePath("/certificates");
  return { message: "Certificate revoked." };
}

export async function reissueCertificateAction(input: unknown): Promise<CertificateActionResult> {
  const actor = await requireRole(["ADMIN"], "/admin/certificates");
  const parsed = reissueSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  }
  const code = parsed.data.code.toUpperCase();
  const certificate = await db.certificate.findUnique({
    where: { code },
    select: {
      id: true,
      revokedAt: true,
      enrollment: { select: { user: { select: { name: true } } } },
    },
  });
  if (!certificate) {
    return { error: "No certificate found" };
  }
  if (certificate.revokedAt) {
    return { error: "This certificate has been revoked" };
  }
  await db.certificate.update({
    where: { id: certificate.id },
    data: { studentName: certificate.enrollment.user.name, pdfKey: null },
  });
  const stored = await storeCertificatePdf(code);
  await logAudit({
    actorId: actor.id,
    action: "certificate.reissue",
    objectType: "Certificate",
    objectId: certificate.id,
    metadata: { code, studentName: certificate.enrollment.user.name },
  });
  revalidatePath("/admin/certificates");
  revalidatePath("/certificates");
  return {
    message: stored
      ? "Certificate reissued with the current name."
      : "The name was updated. The file will be created on the next download.",
  };
}
