"use server";

import { compare, hash } from "bcryptjs";
import { cookies, headers } from "next/headers";
import { AuthError, CredentialsSignin } from "next-auth";
import { Prisma } from "@prisma/client";
import { signIn, signOut } from "@/lib/auth/config";
import { requireUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { rateLimit } from "@/lib/auth/rate-limit";
import {
  ACTIVITY_COOKIE,
  IDLE_MAX_AGE_SECONDS,
  safeNextPath,
} from "@/lib/auth/session-lifetime";
import {
  EMAIL_VERIFY_TTL_MS,
  PASSWORD_RESET_TTL_MS,
  createRawToken,
  hashToken,
  tokenIsActive,
} from "@/lib/auth/tokens";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  profileSchema,
  resetPasswordSchema,
  signupSchema,
} from "@/lib/validation/auth";

export type ActionResult = {
  error?: string;
  code?: "exists";
};

function isRedirectError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    String((error as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")
  );
}

function loginErrorMessage(error: unknown): string {
  if (error instanceof CredentialsSignin) {
    if (error.code === "suspended") {
      return "Your account is suspended. Contact the administrator.";
    }
    if (error.code === "locked") {
      return "Too many attempts. Try again in 15 minutes.";
    }
  }
  if (error instanceof AuthError) {
    return "Email or password is incorrect.";
  }
  return "Email or password is incorrect.";
}

async function clientKey(action: string): Promise<string> {
  const headerList = await headers();
  const ip =
    headerList.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headerList.get("x-real-ip") ||
    "local";
  return `${action}:${ip}`;
}

async function setActivityCookie() {
  const jar = await cookies();
  jar.set(ACTIVITY_COOKIE, "1", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: IDLE_MAX_AGE_SECONDS,
    secure: process.env.NODE_ENV === "production",
  });
}

async function clearActivityCookie() {
  const jar = await cookies();
  jar.delete(ACTIVITY_COOKIE);
}

export async function signupAction(input: unknown): Promise<ActionResult | void> {
  const parsed = signupSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  }
  if (!rateLimit(await clientKey("signup")).ok) {
    return { error: "Too many attempts. Try again later." };
  }

  const email = parsed.data.email.toLowerCase();
  const passwordHash = await hash(parsed.data.password, 12);

  try {
    const user = await db.user.create({
      data: {
        name: parsed.data.name,
        email,
        passwordHash,
        role: "STUDENT",
      },
    });
    await issueVerificationEmail(user.id, user.email, user.name);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: "An account with this email already exists.", code: "exists" };
    }
    throw error;
  }

  await setActivityCookie();
  try {
    await signIn("credentials", {
      email,
      password: parsed.data.password,
      rememberMe: "false",
      redirectTo: safeNextPath(parsed.data.next),
    });
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }
    await clearActivityCookie();
    return { error: loginErrorMessage(error) };
  }
}

export async function loginAction(input: unknown): Promise<ActionResult | void> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  }
  if (!rateLimit(await clientKey("login")).ok) {
    return { error: "Too many attempts. Try again later." };
  }

  const destination = safeNextPath(parsed.data.next);
  if (!parsed.data.rememberMe) {
    await setActivityCookie();
  }

  try {
    await signIn("credentials", {
      email: parsed.data.email.toLowerCase(),
      password: parsed.data.password,
      rememberMe: parsed.data.rememberMe ? "true" : "false",
      redirectTo: destination,
    });
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }
    await clearActivityCookie();
    return { error: loginErrorMessage(error) };
  }
}

export async function logoutAction() {
  await clearActivityCookie();
  await signOut({ redirectTo: "/" });
}

export async function forgotPasswordAction(input: unknown): Promise<ActionResult> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Enter a valid email." };
  }
  if (!rateLimit(await clientKey("forgot-password"), 5).ok) {
    return { error: "Too many attempts. Try again later." };
  }

  const email = parsed.data.email.toLowerCase();
  const user = await db.user.findUnique({ where: { email } });
  if (user && user.status === "ACTIVE") {
    const raw = createRawToken();
    await db.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(raw),
        expiresAt: new Date(Date.now() + PASSWORD_RESET_TTL_MS),
      },
    });
    await sendEmail({
      to: user.email,
      template: "passwordReset",
      data: { name: user.name, url: `${env.APP_URL}/reset-password/${raw}` },
    });
  }

  return {};
}

export async function resetPasswordAction(input: unknown): Promise<ActionResult | void> {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  }

  const token = await db.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(parsed.data.token) },
  });
  if (!token || !tokenIsActive(token.expiresAt, token.usedAt, new Date())) {
    return { error: "This link has expired." };
  }

  const passwordHash = await hash(parsed.data.password, 12);
  const user = await db.user.findUniqueOrThrow({ where: { id: token.userId } });
  const usedAt = new Date();
  await db.$transaction([
    db.user.update({
      where: { id: token.userId },
      data: { passwordHash, failedLoginCount: 0, lockedUntil: null },
    }),
    db.passwordResetToken.updateMany({
      where: { userId: token.userId, usedAt: null },
      data: { usedAt },
    }),
  ]);

  await setActivityCookie();
  try {
    await signIn("credentials", {
      email: user.email,
      password: parsed.data.password,
      rememberMe: "false",
      redirectTo: "/dashboard",
    });
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }
    return { error: "Your password was updated. Log in with the new password." };
  }
}

export async function resendVerificationAction(): Promise<ActionResult> {
  const user = await requireUser("/dashboard");
  if (user.emailVerified) {
    return {};
  }
  if (!rateLimit(`verify:${user.id}`, 5).ok) {
    return { error: "Too many attempts. Try again later." };
  }
  await issueVerificationEmail(user.id, user.email, user.name);
  return {};
}

export async function updateProfileAction(input: unknown): Promise<ActionResult> {
  const user = await requireUser("/profile");
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  }

  await db.user.update({
    where: { id: user.id },
    data: {
      name: parsed.data.name,
      bio: user.role === "TEACHER" ? (parsed.data.bio ?? "") : user.bio,
    },
  });
  return {};
}

export async function changePasswordAction(input: unknown): Promise<ActionResult> {
  const user = await requireUser("/profile");
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  }

  const record = await db.user.findUniqueOrThrow({ where: { id: user.id } });
  const matches = await compare(parsed.data.currentPassword, record.passwordHash);
  if (!matches) {
    return { error: "Current password is incorrect." };
  }

  await db.user.update({
    where: { id: user.id },
    data: { passwordHash: await hash(parsed.data.password, 12) },
  });
  return {};
}

async function issueVerificationEmail(userId: string, email: string, name: string) {
  const raw = createRawToken();
  await db.emailVerificationToken.deleteMany({
    where: { userId, usedAt: null },
  });
  await db.emailVerificationToken.create({
    data: {
      userId,
      tokenHash: hashToken(raw),
      expiresAt: new Date(Date.now() + EMAIL_VERIFY_TTL_MS),
    },
  });
  await sendEmail({
    to: email,
    template: "verifyEmail",
    data: { name, url: `${env.APP_URL}/verify-email/${raw}` },
  });
}
