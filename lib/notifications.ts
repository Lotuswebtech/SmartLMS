import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import type { EmailTemplateKey } from "@/lib/settings-data";

export async function notifyUser(input: {
  userId: string;
  message: string;
  link: string;
  email: { to: string; template: EmailTemplateKey; data: Record<string, string> };
}): Promise<void> {
  await db.notification.create({
    data: {
      userId: input.userId,
      message: input.message,
      link: input.link,
    },
  });
  try {
    await sendEmail({ to: input.email.to, template: input.email.template, data: input.email.data });
  } catch (error) {
    console.error("[email] notification email failed", error);
  }
}
