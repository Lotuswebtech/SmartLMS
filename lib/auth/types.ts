import type { DefaultSession } from "next-auth";
import type { Role } from "@prisma/client";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: Role;
      emailVerified: Date | null;
      rememberMe: boolean;
    } & DefaultSession["user"];
  }

  interface User {
    role?: Role;
    rememberMe?: boolean;
    emailVerified?: Date | null;
    sessionVersion?: number;
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    id?: string;
    role?: Role;
    rememberMe?: boolean;
    emailVerified?: string | null;
    sessionVersion?: number;
    lastActive?: number;
  }
}

export {};
