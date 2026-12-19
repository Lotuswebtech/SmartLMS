"use server";

import { z } from "zod";
import { rateLimit } from "@/lib/auth/rate-limit";

const reportSchema = z.object({
  message: z.string().trim().max(500),
  digest: z.string().trim().max(120).optional(),
});

export async function reportClientError(input: unknown): Promise<void> {
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) {
    return;
  }
  if (!rateLimit("client-error", 30, 60_000).ok) {
    return;
  }
  console.error("Client error boundary", parsed.data.digest ?? "", parsed.data.message);
}
