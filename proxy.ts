import type { NextFetchEvent, NextMiddleware, NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { ACTIVITY_COOKIE, IDLE_MAX_AGE_SECONDS } from "@/lib/auth/session-lifetime";

const protectedPrefixes = ["/dashboard", "/learn", "/certificates", "/profile", "/teach", "/admin"];
const sessionCookieNames = ["authjs.session-token", "__Secure-authjs.session-token"];

function isProtected(pathname: string): boolean {
  if (pathname === "/certificates/check" || pathname.startsWith("/certificates/check/")) {
    return false;
  }
  return protectedPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

const handleAuth = auth((request) => {
  const { pathname, search } = request.nextUrl;
  const protectedPath = isProtected(pathname);

  if (protectedPath && !request.auth?.user) {
    const login = new URL("/login", request.nextUrl.origin);
    login.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(login);
  }

  const response = NextResponse.next();
  const user = request.auth?.user;
  if (!user || user.rememberMe || !protectedPath) {
    return response;
  }

  if (!request.cookies.get(ACTIVITY_COOKIE)) {
    const login = new URL("/login", request.nextUrl.origin);
    login.searchParams.set("next", `${pathname}${search}`);
    const redirect = NextResponse.redirect(login);
    for (const name of sessionCookieNames) {
      redirect.cookies.set(name, "", { path: "/", maxAge: 0 });
    }
    redirect.cookies.set(ACTIVITY_COOKIE, "", { path: "/", maxAge: 0 });
    return redirect;
  }

  response.cookies.set(ACTIVITY_COOKIE, "1", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: IDLE_MAX_AGE_SECONDS,
    secure: process.env.NODE_ENV === "production",
  });
  return response;
});

export function proxy(request: NextRequest, event: NextFetchEvent) {
  return (handleAuth as unknown as NextMiddleware)(request, event);
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/learn/:path*",
    "/certificates/:path*",
    "/profile/:path*",
    "/teach/:path*",
    "/admin/:path*",
    "/dashboard",
    "/learn",
    "/certificates",
    "/profile",
    "/teach",
    "/admin",
  ],
};
