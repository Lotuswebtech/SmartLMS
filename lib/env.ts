import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z
    .string()
    .min(1, "DATABASE_URL is required (Railway PostgreSQL public URL)"),
  AUTH_SECRET: z
    .string()
    .min(1, "AUTH_SECRET is required (run: openssl rand -base64 32)"),
  APP_URL: z.string().url("APP_URL must be a valid URL"),
  EMAIL_FROM: z.string().min(1, "EMAIL_FROM is required"),
  RESEND_API_KEY: z.string().optional().default(""),
  S3_ENDPOINT: z.string().optional().default(""),
  S3_REGION: z.string().optional().default("auto"),
  S3_BUCKET: z.string().optional().default(""),
  S3_ACCESS_KEY_ID: z.string().optional().default(""),
  S3_SECRET_ACCESS_KEY: z.string().optional().default(""),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");

    throw new Error(
      `Invalid environment variables. Copy .env.example to .env and fill in values:\n${details}`,
    );
  }

  return parsed.data;
}

/** Validated environment. Throws a clear error if required vars are missing. */
export const env = loadEnv();
