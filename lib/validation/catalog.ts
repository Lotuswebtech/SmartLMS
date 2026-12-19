import { z } from "zod";

export const leaveCourseSchema = z.object({
  courseId: z.string().trim().min(1),
});
