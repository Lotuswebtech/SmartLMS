import { Resend } from "resend";
import { env } from "@/lib/env";
import { getSettings } from "@/lib/settings";
import type { EmailTemplateKey } from "@/lib/settings-data";

type SendEmailInput = {
  to: string;
  template: EmailTemplateKey;
  data: Record<string, string>;
};

function fill(template: string, data: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => data[key] ?? "");
}

export async function sendEmail({ to, template, data }: SendEmailInput): Promise<void> {
  const settings = await getSettings();
  const message = settings.emailTemplates[template];
  const values = { siteName: settings.siteName, ...data };
  await deliverEmail(to, fill(message.subject, values), fill(message.body, values));
}

export async function sendPlainEmail(input: {
  to: string;
  subject: string;
  text: string;
}): Promise<void> {
  await deliverEmail(input.to, input.subject, input.text);
}

async function deliverEmail(to: string, subject: string, body: string): Promise<void> {
  if (!env.RESEND_API_KEY) {
    console.log(`[email] to=${to}\nsubject=${subject}\n${body}`);
    return;
  }

  const resend = new Resend(env.RESEND_API_KEY);
  await resend.emails.send({
    from: env.EMAIL_FROM,
    to,
    subject,
    text: body,
  });
}
