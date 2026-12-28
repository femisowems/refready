import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { findToken } from "@/lib/tokens";
import { createSession } from "@/lib/auth";
import { cookies } from "next/headers";
import { safeNext } from "@/lib/author-auth";

export async function GET(req: Request) {
  const raw = new URL(req.url).searchParams.get("token") ?? "";
  const t = await findToken(raw, "magic_link");
  if (!t || t.expired || t.usedAt || !t.userId) {
    return NextResponse.redirect(new URL("/login?error=expired", req.url));
  }
  await db.capabilityToken.update({ where: { id: t.id }, data: { usedAt: new Date() } });
  await createSession(t.userId);
  const jar = await cookies();
  const next = safeNext(jar.get("rr_next")?.value);
  jar.delete("rr_next");
  return NextResponse.redirect(new URL(next, req.url));
}
