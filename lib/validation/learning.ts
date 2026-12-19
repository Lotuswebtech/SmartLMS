import { z } from "zod";

export const lessonIdSchema = z.object({
  lessonId: z.string().trim().min(1),
});

export const videoPositionSchema = z.object({
  lessonId: z.string().trim().min(1),
  seconds: z.number().int().min(0).max(24 * 60 * 60),
});
