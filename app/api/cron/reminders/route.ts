import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createToken } from "@/lib/tokens";
import { sendEmail, templates } from "@/lib/email";
import { appUrl } from "@/lib/tokens";
import { dueReminder, inQuietHours } from "@/lib/reminders";
import { NUDGE_MAX } from "@/lib/nudge";
import { inviteDays, shouldAutoArchive } from "@/lib/archive";
export const dynamic = "force-dynamic";
// Vercel Cron (daily). Day2/day5/deadline-1, quiet hours, stop on
// complete/decline/withdraw. SMS is not implemented (issue #17).
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`)
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const referees = await db.referee.findMany({
    where: { status: { in: ["invited", "opened", "quiet", "consented"] }, inviteSentAt: { not: null } },
    include: { packet: { include: { owner: true } }, response: true,
      emailEvents: { select: { template: true } } },
    take: 200,
  });
  let sent = 0; let archived = 0;
  for (const r of referees) {
    if (!shouldAutoArchive(r)) continue;
    await db.referee.update({ where: { id: r.id }, data: { status: "archived" } });
    await db.activity.create({ data: { packetId: r.packetId,
      message: `${r.name} auto-archived after 14 days with no response — consider activating your backup` } });
    const t = templates.referenceUpdated({ referee: r.name, employer: r.packet.employerName,
      link: appUrl(`/packets/${r.packetId}`) });
    await sendEmail({ to: r.packet.owner.email,
      subject: `${r.name} archived — no response in 14 days`,
      text: `${r.name} did not respond within 14 days and was archived. Try again with a fresh invite, or activate your backup.\n\n${t.text}`,
      html: t.html, template: "auto_archived", refereeId: r.id });
    archived++;
  }
  for (const r of referees) {
    const due = dueReminder(r.inviteSentAt, r.packet.deadline,
      r.emailEvents.map((e) => e.template));
    if (!due || r.nudgeCount >= NUDGE_MAX) continue;
    if (inQuietHours(r.response?.timezone ?? r.packet.owner.timezone)) continue;
    const raw = await createToken({ purpose: "referee_invite", refereeId: r.id,
      packetId: r.packetId, email: r.email, days: inviteDays(r.packet.deadline) });
    const t = templates.reminder({ candidate: r.packet.owner.name ?? r.packet.owner.email,
      employer: r.packet.employerName, link: appUrl(`/r/${raw}`) });
    await sendEmail({ to: r.email, subject: t.subject, text: t.text, html: t.html,
      template: due, refereeId: r.id });
    await db.referee.update({ where: { id: r.id },
      data: { lastNudgeAt: new Date(), nudgeCount: { increment: 1 } } });
    await db.activity.create({ data: { packetId: r.packetId,
      message: `Automatic reminder sent to ${r.name} (${due.replace("reminder_", "")})` } });
    sent++;
  }
  return NextResponse.json({ ok: true, checked: referees.length, sent, archived });
}
