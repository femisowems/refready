import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { newRawToken } from "@/lib/tokens";
import { buildGoogleAuthUrl, isGoogleConfigured, GOOGLE_STATE_COOKIE } from "@/lib/google";

export async function GET(req: Request) {
  if (!isGoogleConfigured()) {
    return NextResponse.redirect(new URL("/login?error=google", req.url));
  }
  const state = newRawToken();
  const jar = await cookies();
  jar.set(GOOGLE_STATE_COOKIE, state, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
    path: "/", maxAge: 600,
  });
  return NextResponse.redirect(buildGoogleAuthUrl(state));
}
