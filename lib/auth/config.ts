import "./types";
import { compare } from "bcryptjs";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import type { Role } from "@prisma/client";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { applyFailedLogin, isLocked } from "@/lib/auth/lockout";
import { REMEMBER_MAX_AGE_SECONDS } from "@/lib/auth/session-lifetime";

class AccountSuspended extends CredentialsSignin {
  code = "suspended";
}

class AccountLocked extends CredentialsSignin {
  code = "locked";
}

function asBoolean(value: unknown): boolean {
  return value === true || value === "true" || value === "on";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  secret: env.AUTH_SECRET,
  session: {
    strategy: "jwt",
    maxAge: REMEMBER_MAX_AGE_SECONDS,
  },
  pages: {
    signIn: "/login",
  },
  providers: [
    Credentials({
      credentials: {
        email: {},
        password: {},
        rememberMe: {},
      },
      async authorize(credentials) {
        const email = String(credentials.email ?? "").trim().toLowerCase();
        const password = String(credentials.password ?? "");
        const rememberMe = asBoolean(credentials.rememberMe);
        if (!email || !password) {
          return null;
        }

        const user = await db.user.findUnique({ where: { email } });
        if (!user) {
          return null;
        }

        const now = new Date();
        if (isLocked(user.lockedUntil, now)) {
          throw new AccountLocked();
        }

        const passwordMatches = await compare(password, user.passwordHash);
        if (!passwordMatches) {
          const next = applyFailedLogin(
            { failedLoginCount: user.failedLoginCount, lockedUntil: user.lockedUntil },
            now,
          );
          await db.user.update({
            where: { id: user.id },
            data: next,
          });
          if (next.lockedUntil) {
            throw new AccountLocked();
          }
          return null;
        }

        if (user.status === "SUSPENDED") {
          throw new AccountSuspended();
        }

        await db.user.update({
          where: { id: user.id },
          data: {
            failedLoginCount: 0,
            lockedUntil: null,
            lastLoginAt: now,
          },
        });

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          emailVerified: user.emailVerified,
          rememberMe,
          sessionVersion: user.sessionVersion,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user?.id) {
        token.id = user.id;
        token.role = user.role;
        token.rememberMe = Boolean(user.rememberMe);
        token.emailVerified = user.emailVerified ? new Date(user.emailVerified).toISOString() : null;
        token.sessionVersion = user.sessionVersion ?? 0;
        return token;
      }

      if (!token.id) {
        return token;
      }

      const record = await db.user.findUnique({
        where: { id: token.id },
        select: { sessionVersion: true, status: true, role: true },
      });
      const version = typeof token.sessionVersion === "number" ? token.sessionVersion : 0;
      if (!record || record.status !== "ACTIVE" || record.sessionVersion !== version) {
        return null;
      }
      token.role = record.role;
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id ?? "";
        session.user.role = (token.role ?? "STUDENT") as Role;
        session.user.emailVerified = token.emailVerified ? new Date(token.emailVerified) : null;
        session.user.rememberMe = Boolean(token.rememberMe);
      }
      return session;
    },
  },
});
