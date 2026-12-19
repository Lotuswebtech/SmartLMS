import { z } from "zod";

export const reviewCourseSchema = z.object({
  courseId: z.string().min(1),
});

export const requestChangesSchema = reviewCourseSchema.extend({
  comment: z.string().trim().min(10, "Write at least 10 characters.").max(2000),
});

export const reassignCourseSchema = reviewCourseSchema.extend({
  ownerId: z.string().min(1, "Choose a teacher."),
});

export const notificationIdSchema = z.object({
  id: z.string().min(1),
});
