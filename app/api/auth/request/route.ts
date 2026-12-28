import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { createToken, appUrl } from "@/lib/tokens";
import { sendEmail, templates } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";
import { safeNext } from "@/lib/author-auth";
import { cookies } from "next/headers";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const parsed = z.object({ email: z.string().email(), name: z.string().max(120).optional(), next: z.string().max(300).optional() }).safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid email." }, { status: 400 });
  const email = parsed.data.email.toLowerCase();
  if (!rateLimit(`magic:${email}`, 5, 60000)) return NextResponse.json({ error: "Too many requests. Wait a minute." }, { status: 429 });
  const user = await db.user.upsert({ where: { email }, update: {}, create: { email, name: parsed.data.name } });
  // 30-minute magic link: createToken works in days, so set expiry manually via days fraction.
  const raw = await createToken({ purpose: "magic_link", email, userId: user.id, days: 30 / 1440 });
  const link = appUrl(`/api/auth/verify?token=${raw}`);
  const t = templates.magicLink(link);
  await sendEmail({ to: email, subject: t.subject, text: t.text, html: t.html, template: "magic_link" });
  const dev = !process.env.POSTMARK_SERVER_TOKEN && (process.env.NODE_ENV !== "production" || process.env.ALLOW_DEV_MAGIC_LINK === "true");
  if (parsed.data.next) (await cookies()).set("rr_next", safeNext(parsed.data.next),
    { httpOnly: true, sameSite: "lax", path: "/", maxAge: 3600 });
  return NextResponse.json({ ok: true, ...(dev ? { devLink: link } : {}) });
}
