import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { findToken } from "@/lib/tokens";
import { createSession } from "@/lib/auth";

export async function GET(req: Request) {
  const raw = new URL(req.url).searchParams.get("token") ?? "";
  const t = await findToken(raw, "magic_link");
  if (!t || t.expired || t.usedAt || !t.userId) {
    return NextResponse.redirect(new URL("/login?error=expired", req.url));
  }
  await db.capabilityToken.update({ where: { id: t.id }, data: { usedAt: new Date() } });
  await createSession(t.userId);
  return NextResponse.redirect(new URL("/dashboard", req.url));
}
