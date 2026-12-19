import { cache } from "react";
import { z } from "zod";
import { db } from "@/lib/db";
import {
  emailTemplateKeys,
  settingDefaults,
  type EmailTemplate,
  type SettingKey,
  type Settings,
} from "@/lib/settings-data";

const templateSchema = z.object({
  subject: z.string().min(1),
  body: z.string().min(1),
});

const emailTemplatesSchema = z.object(
  Object.fromEntries(emailTemplateKeys.map((key) => [key, templateSchema])) as Record<
    (typeof emailTemplateKeys)[number],
    typeof templateSchema
  >,
);

const settingSchemas = {
  siteName: z.string().min(1),
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  certificateThresholdPercent: z.number().int().min(1).max(100),
  certificatePageSize: z.enum(["letter", "a4"]),
  footer: z.string(),
  contactEmail: z.string().min(1),
  logoKey: z.string(),
  faviconKey: z.string(),
  signatoryName: z.string(),
  signatoryTitle: z.string(),
  signatureKey: z.string(),
  privacyHtml: z.string(),
  termsHtml: z.string(),
  emailTemplates: emailTemplatesSchema,
} satisfies { [K in SettingKey]: z.ZodType<Settings[K]> };

function parseStored(key: SettingKey, value: unknown): Settings[SettingKey] | undefined {
  const schema = settingSchemas[key] as z.ZodType<Settings[SettingKey]>;
  const parsed = schema.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}

async function readSettings(): Promise<Settings> {
  const rows = await db.setting.findMany();
  const merged: Settings = {
    ...settingDefaults,
    emailTemplates: { ...settingDefaults.emailTemplates },
  };

  for (const row of rows) {
    if (!(row.key in settingDefaults)) {
      continue;
    }
    const key = row.key as SettingKey;
    const value = parseStored(key, row.value);
    if (value !== undefined) {
      (merged as Record<SettingKey, Settings[SettingKey]>)[key] = value;
    }
  }

  return merged;
}

/** Cached for the current server request. A missing key falls back to the default. */
export const getSettings = cache(readSettings);

export async function getSetting<K extends SettingKey>(key: K): Promise<Settings[K]> {
  const settings = await getSettings();
  return settings[key];
}

export async function updateSettings(partial: Partial<Settings>): Promise<void> {
  const entries = Object.entries(partial) as [SettingKey, Settings[SettingKey]][];
  if (entries.length === 0) {
    return;
  }

  await db.$transaction(
    entries.map(([key, value]) =>
      db.setting.upsert({
        where: { key },
        create: { key, value },
        update: { value },
      }),
    ),
  );
}

export type { EmailTemplate, SettingKey, Settings };
export { settingDefaults };
