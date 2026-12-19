import { z } from "zod";

export const quizOptionSchema = z.object({
  id: z.string().trim().min(1).max(40),
  text: z.string().trim().min(1, "Enter the option.").max(500),
});

export const quizQuestionSchema = z
  .object({
    id: z.string().trim().min(1),
    text: z.string().trim().min(1, "Enter the question.").max(2000),
    options: z.array(quizOptionSchema).min(2, "Add at least 2 options.").max(6, "Use at most 6 options."),
    correctOptionId: z.string().trim().min(1, "Choose the correct option."),
    explanation: z.string().trim().max(2000).default(""),
  })
  .refine((question) => question.options.some((option) => option.id === question.correctOptionId), {
    message: "Choose the correct option.",
  });

export const updateQuizSettingsSchema = z.object({
  quizId: z.string().trim().min(1),
  passMark: z.number().int().min(1).max(100),
  maxAttempts: z.number().int().min(1).max(100).nullable(),
  shuffleQuestions: z.boolean(),
  requiredForCertificate: z.boolean(),
});

export const addQuizQuestionSchema = z.object({
  quizId: z.string().trim().min(1),
  confirmed: z.boolean().default(false),
});

export const saveQuizQuestionSchema = quizQuestionSchema.and(
  z.object({
    confirmed: z.boolean().default(false),
  }),
);

export const deleteQuizQuestionSchema = z.object({
  id: z.string().trim().min(1),
  confirmed: z.boolean().default(false),
});

export const reorderQuizQuestionsSchema = z.object({
  quizId: z.string().trim().min(1),
  ids: z.array(z.string().trim().min(1)).min(1),
  confirmed: z.boolean().default(false),
});

export const submitQuizAttemptSchema = z.object({
  lessonId: z.string().trim().min(1),
  clientAttemptId: z.string().uuid(),
  answers: z.record(z.string(), z.string()),
});

export const grantExtraAttemptsSchema = z.object({
  enrollmentId: z.string().trim().min(1),
  quizId: z.string().trim().min(1),
  extraAttempts: z.number().int().min(1).max(20),
});

export const storedOptionsSchema = z.array(quizOptionSchema).min(2).max(6);
