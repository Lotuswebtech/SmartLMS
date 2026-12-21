import { NextResponse } from "next/server";

/** Auth.js was replaced by Clerk. Keep the route so old bookmarks do not 404. */
export function GET() {
  return NextResponse.redirect(new URL("/login", process.env.APP_URL ?? "http://localhost:3000"));
}

export function POST() {
  return NextResponse.json({ error: "Use Clerk authentication." }, { status: 410 });
}
