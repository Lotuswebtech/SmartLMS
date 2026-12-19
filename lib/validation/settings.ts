import { z } from "zod";
import { emailTemplateKeys } from "@/lib/settings-data";
import { isStoredFileKey } from "@/lib/storage/paths";

function fileKey(prefix: string) {
  return z.string().refine((value) => value === "" || (isStoredFileKey(value) && value.startsWith(`${prefix}/`)), {
    message: "Upload the file again.",
  });
}

export const brandingSchema = z.object({
  siteName: z.string().trim().min(1, "Enter a site name.").max(80),
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a color like #2563eb."),
  footer: z.string().trim().max(200),
  contactEmail: z.string().trim().email("Enter a valid email."),
  logoKey: fileKey("logos"),
  faviconKey: fileKey("favicons"),
});

export const certificateSettingsSchema = z.object({
  signatoryName: z.string().trim().max(100),
  signatoryTitle: z.string().trim().max(100),
  signatureKey: fileKey("signatures"),
  certificatePageSize: z.enum(["letter", "a4"]),
});

export const emailTemplatesSchema = z.object(
  Object.fromEntries(
    emailTemplateKeys.map((key) => [
      key,
      z.object({
        subject: z.string().trim().min(1, "Enter a subject.").max(200),
        body: z.string().trim().min(1, "Enter a message.").max(5000),
      }),
    ]),
  ) as Record<
    (typeof emailTemplateKeys)[number],
    z.ZodObject<{ subject: z.ZodString; body: z.ZodString }>
  >,
);

export const legalSettingsSchema = z.object({
  privacyHtml: z.string().max(100_000),
  termsHtml: z.string().max(100_000),
});

export const categorySchema = z.object({
  id: z.string().min(1).optional(),
  name: z.string().trim().min(1, "Enter a name.").max(80),
  slug: z
    .string()
    .trim()
    .min(1, "Enter an address.")
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and hyphens."),
  description: z.string().trim().max(500),
});

export const reorderCategoriesSchema = z.object({
  ids: z.array(z.string().min(1)).min(1),
});

export type BrandingInput = z.infer<typeof brandingSchema>;
export type CertificateSettingsInput = z.infer<typeof certificateSettingsSchema>;
export type CategoryInput = z.infer<typeof categorySchema>;
