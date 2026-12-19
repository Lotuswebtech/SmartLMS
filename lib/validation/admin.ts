import { z } from "zod";
import { passwordError } from "@/lib/auth/password";

const passwordSchema = z.string().superRefine((value, ctx) => {
  const error = passwordError(value);
  if (error) {
    ctx.addIssue({ code: "custom", message: error });
  }
});

export const inviteTeacherSchema = z.object({
  email: z.string().trim().email("Enter a valid email."),
  name: z.string().trim().max(100).optional(),
});

export const acceptInviteSchema = z
  .object({
    token: z.string().min(1),
    name: z.string().trim().min(1, "Enter your name.").max(100),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export const changeRoleSchema = z.object({
  userId: z.string().min(1),
  role: z.enum(["STUDENT", "TEACHER", "ADMIN"]),
});

export const setStatusSchema = z.object({
  userId: z.string().min(1),
  status: z.enum(["ACTIVE", "SUSPENDED"]),
});

export const userIdSchema = z.object({
  userId: z.string().min(1),
});

export const invitationIdSchema = z.object({
  invitationId: z.string().min(1),
});

export type InviteTeacherInput = z.infer<typeof inviteTeacherSchema>;
export type AcceptInviteInput = z.infer<typeof acceptInviteSchema>;
export type ChangeRoleInput = z.infer<typeof changeRoleSchema>;
