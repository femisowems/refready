import { cookies } from "next/headers";
import { db } from "./db";
import { hashToken, newRawToken } from "./tokens";

const COOKIE = "refready_session";
export async function createSession(userId: string) {
  const raw = newRawToken();
  await db.session.create({ data: { userId, tokenHash: hashToken(raw), expiresAt: new Date(Date.now() + 30 * 86400000) } });
  const jar = await cookies();
  jar.set(COOKIE, raw, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 30 * 86400 });
}
export async function currentUser() {
  const jar = await cookies();
  const raw = jar.get(COOKIE)?.value;
  if (!raw) return null;
  const s = await db.session.findUnique({ where: { tokenHash: hashToken(raw) }, include: { user: true } });
  if (!s || s.expiresAt.getTime() < Date.now()) return null;
  return s.user;
}
export async function destroySession() {
  const jar = await cookies();
  const raw = jar.get(COOKIE)?.value;
  if (raw) await db.session.deleteMany({ where: { tokenHash: hashToken(raw) } });
  jar.delete(COOKIE);
}
