import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { safeNext } from "@/lib/author-auth";
import { googleRedirectUri, isGoogleConfigured, parseGoogleProfile, statesMatch, GOOGLE_STATE_COOKIE } from "@/lib/google";

function fail(req: Request) {
  return NextResponse.redirect(new URL("/login?error=google", req.url));
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const jar = await cookies();
  const expected = jar.get(GOOGLE_STATE_COOKIE)?.value;
  jar.delete(GOOGLE_STATE_COOKIE);
  if (!isGoogleConfigured() || !code || url.searchParams.get("error") ||
      !statesMatch(expected, url.searchParams.get("state"))) {
    return fail(req);
  }
  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID ?? "",
        client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
        redirect_uri: googleRedirectUri(),
        grant_type: "authorization_code",
      }),
    });
    if (!tokenRes.ok) return fail(req);
    const tokens = (await tokenRes.json()) as { access_token?: string };
    if (!tokens.access_token) return fail(req);
    const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    if (!infoRes.ok) return fail(req);
    const profile = parseGoogleProfile(await infoRes.json());
    if (!profile) return fail(req);
    const user = await db.user.upsert({
      where: { email: profile.email },
      update: profile.name ? { name: profile.name } : {},
      create: { email: profile.email, name: profile.name },
    });
    await createSession(user.id);
    const jar = await cookies();
    const next = safeNext(jar.get("rr_next")?.value);
    jar.delete("rr_next");
    return NextResponse.redirect(new URL(next, req.url));
  } catch {
    return fail(req);
  }
}
