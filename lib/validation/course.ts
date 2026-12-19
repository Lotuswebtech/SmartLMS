import { z } from "zod";

const lessonTypes = ["VIDEO", "READING", "PDF", "QUIZ"] as const;

export const courseDetailsSchema = z.object({
  title: z.string().trim().min(1, "Enter a title.").max(200),
  categoryId: z.string().trim().min(1, "Choose a category."),
  summary: z.string().trim().max(200, "The summary can be at most 200 characters."),
  description: z.string().max(100_000).default(""),
  learningOutcomes: z
    .array(z.string().trim().min(1).max(200))
    .max(8, "Add up to 8 things students will learn."),
  coverImageKey: z.string().max(300).default(""),
  certificateEnabled: z.boolean(),
});

export const createCourseSchema = courseDetailsSchema.extend({
  summary: z.string().trim().min(1, "Add a short summary.").max(200, "The summary can be at most 200 characters."),
});

export const updateCourseSchema = courseDetailsSchema.extend({
  id: z.string().trim().min(1),
});

export const moduleTitleSchema = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(1, "Enter a module title.").max(200),
});

export const addModuleSchema = z.object({
  courseId: z.string().trim().min(1),
});

export const addLessonSchema = z.object({
  moduleId: z.string().trim().min(1),
  type: z.enum(lessonTypes),
});

export const lessonContentSchema = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(1, "Enter a lesson title.").max(200),
  videoUrl: z.string().max(2000).default(""),
  estimatedMinutes: z.number().int().min(0).max(600),
  bodyHtml: z.string().max(200_000).default(""),
  pdfKey: z.string().max(300).default(""),
  pdfDownloadable: z.boolean().default(true),
});

export const reorderOutlineSchema = z.object({
  courseId: z.string().trim().min(1),
  modules: z.array(
    z.object({
      id: z.string().trim().min(1),
      lessonIds: z.array(z.string().trim().min(1)),
    }),
  ),
});

export const courseIdSchema = z.object({
  courseId: z.string().trim().min(1),
});

export const recordIdSchema = z.object({
  id: z.string().trim().min(1),
});
