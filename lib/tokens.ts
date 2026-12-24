import { createHash, randomBytes } from "node:crypto";
import { db } from "./db";

export function newRawToken(): string { return randomBytes(32).toString("base64url"); }
export function hashToken(raw: string): string {
  return createHash("sha256").update(`${process.env.SESSION_SECRET ?? "dev-secret"}:${raw}`).digest("hex");
}
export async function createToken(opts: {
  purpose: string; days?: number; email?: string; userId?: string;
  packetId?: string; refereeId?: string; shareLinkId?: string; employerRequestId?: string;
}): Promise<string> {
  const raw = newRawToken();
  await db.capabilityToken.create({ data: {
    purpose: opts.purpose, tokenHash: hashToken(raw), email: opts.email,
    userId: opts.userId, packetId: opts.packetId, refereeId: opts.refereeId,
    shareLinkId: opts.shareLinkId, employerRequestId: opts.employerRequestId,
    expiresAt: new Date(Date.now() + (opts.days ?? 14) * 86400000),
  }});
  return raw;
}
export async function findToken(raw: string, purpose?: string) {
  if (!raw || raw.length < 10) return null;
  const t = await db.capabilityToken.findUnique({ where: { tokenHash: hashToken(raw) } });
  if (!t) return null;
  if (purpose && t.purpose !== purpose) return null;
  if (t.revokedAt || t.expiresAt.getTime() < Date.now()) return { ...t, expired: true as const };
  return { ...t, expired: false as const };
}
export function appUrl(path: string): string {
  return `${(process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "")}${path}`;
}
