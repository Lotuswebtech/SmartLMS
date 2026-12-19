"use server";

import { revalidatePath, updateTag } from "next/cache";
import { requireRole } from "@/lib/auth/guards";
import { logAudit } from "@/lib/audit";
import { sanitizeRichText } from "@/lib/sanitize";
import { sendEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { updateSettings } from "@/lib/settings";
import { emailTemplateKeys, type EmailTemplateKey } from "@/lib/settings-data";
import {
  brandingSchema,
  certificateSettingsSchema,
  emailTemplatesSchema,
  legalSettingsSchema,
} from "@/lib/validation/settings";

export type ActionResult = { error?: string };

function firstError(error: { issues: { message: string }[] }): string {
  return error.issues[0]?.message ?? "Check the form and try again.";
}

async function record(actorId: string, section: string, keys: string[]) {
  await logAudit({
    actorId,
    action: "settings.updated",
    objectType: "Setting",
    objectId: section,
    metadata: { keys },
  });
  updateTag("settings");
  revalidatePath("/", "layout");
  revalidatePath("/admin/settings");
  revalidatePath("/privacy");
  revalidatePath("/terms");
}

export async function saveBrandingAction(input: unknown): Promise<ActionResult> {
  const actor = await requireRole(["ADMIN"], "/admin/settings");
  const parsed = brandingSchema.safeParse(input);
  if (!parsed.success) {
    return { error: firstError(parsed.error) };
  }
  await updateSettings(parsed.data);
  await record(actor.id, "branding", Object.keys(parsed.data));
  return {};
}

export async function saveCertificateSettingsAction(input: unknown): Promise<ActionResult> {
  const actor = await requireRole(["ADMIN"], "/admin/settings");
  const parsed = certificateSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return { error: firstError(parsed.error) };
  }
  await updateSettings(parsed.data);
  await record(actor.id, "certificate", Object.keys(parsed.data));
  return {};
}

export async function saveEmailTemplatesAction(input: unknown): Promise<ActionResult> {
  const actor = await requireRole(["ADMIN"], "/admin/settings");
  const parsed = emailTemplatesSchema.safeParse(input);
  if (!parsed.success) {
    return { error: firstError(parsed.error) };
  }
  await updateSettings({ emailTemplates: parsed.data });
  await record(actor.id, "emailTemplates", ["emailTemplates"]);
  return {};
}

export async function saveLegalSettingsAction(input: unknown): Promise<ActionResult> {
  const actor = await requireRole(["ADMIN"], "/admin/settings");
  const parsed = legalSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return { error: firstError(parsed.error) };
  }
  await updateSettings({
    privacyHtml: sanitizeRichText(parsed.data.privacyHtml),
    termsHtml: sanitizeRichText(parsed.data.termsHtml),
  });
  await record(actor.id, "legal", ["privacyHtml", "termsHtml"]);
  return {};
}

export async function sendTestEmailAction(template: EmailTemplateKey): Promise<ActionResult> {
  const actor = await requireRole(["ADMIN"], "/admin/settings");
  if (!emailTemplateKeys.includes(template)) {
    return { error: "Choose an email template." };
  }
  await sendEmail({
    to: actor.email,
    template,
    data: {
      name: actor.name,
      url: env.APP_URL,
      courseTitle: "Sample course",
      comment: "Please add a short summary.",
    },
  });
  return {};
}
