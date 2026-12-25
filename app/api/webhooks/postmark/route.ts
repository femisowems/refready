import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sendEmail, templates } from "@/lib/email";

// Postmark bounce/complaint webhook. Marks the referee bounced and alerts
// the candidate immediately — unreachable referees are a core failure mode.
export async function POST(req: Request) {
  const secret = process.env.POSTMARK_WEBHOOK_SECRET;
  if (secret && req.headers.get("x-refready-webhook-secret") !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json().catch(() => ({})) as { RecordType?: string; Email?: string; Type?: string };
  const email = body.Email?.toLowerCase();
  if (!email) return NextResponse.json({ ok: true });
  const isBounce = body.RecordType === "Bounce" || body.RecordType === "SpamComplaint";
  if (isBounce) {
    const referees = await db.referee.findMany({ where: { email }, include: { packet: { include: { owner: true } } } });
    for (const r of referees) {
      await db.referee.update({ where: { id: r.id }, data: { status: "bounced" } });
      await db.emailEvent.create({ data: { refereeId: r.id, toEmail: email, template: "bounce_webhook", provider: "postmark", status: "bounced", detail: body.Type } });
      const t = templates.bouncedAlert({ referee: r.name, email });
      await sendEmail({ to: r.packet.owner.email, subject: t.subject, text: t.text, html: t.html, template: "bounced_alert", refereeId: r.id });
    }
  }
  return NextResponse.json({ ok: true });
}
