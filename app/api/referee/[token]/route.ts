import { NextResponse } from "next/server";
import { z } from "zod";
import { parseCustomQuestions } from "@/lib/identity";
import { db } from "@/lib/db";
import { findToken } from "@/lib/tokens";
import { sendEmail, templates } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";
import { appUrl } from "@/lib/tokens";
import { issueEditLinkAndReceipt } from "@/lib/edit-link";

async function load(raw: string) {
  const t = await findToken(raw, "referee_invite");
  if (!t || !t.refereeId) return null;
  const referee = await db.referee.findUnique({ where: { id: t.refereeId },
    include: { packet: { include: { owner: true, employerRequest: true } }, response: true, bookings: true,
      consents: { orderBy: { grantedAt: "asc" },
        select: { scope: true, granted: true, grantedAt: true, revokedAt: true, expiresAt: true, employerName: true, roleTitle: true } } } });
  return referee ? { t, referee } : null;
}
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const found = await load(token);
  if (!found) return NextResponse.json({ error: "invalid" }, { status: 404 });
  if (found.t.expired) return NextResponse.json({ error: "expired" }, { status: 410 });
  const { referee } = found;
  if (referee.status === "invited") {
    await db.referee.update({ where: { id: referee.id }, data: { status: "opened", openedAt: new Date() } });
  }
  return NextResponse.json({
    candidate: referee.packet.owner.name ?? referee.packet.owner.email,
    employer: referee.packet.employerName, role: referee.packet.roleTitle,
    deadline: referee.packet.deadline, kind: referee.packet.kind,
    referee: { name: referee.name, email: referee.email, title: referee.title, company: referee.company, status: referee.status },
    response: referee.response, bookings: referee.bookings, consents: referee.consents,
    customQuestions: parseCustomQuestions(referee.packet.employerRequest?.note),
  });
}

const bodySchema = z.object({
  action: z.enum(["autosave", "submit", "decline", "book", "request_edit_link"]),
  style: z.enum(["quick", "written"]).optional(),
  answers: z.record(z.unknown()).optional(),
  confirmedName: z.string().max(120).optional(), confirmedTitle: z.string().max(120).optional(),
  confirmedCompany: z.string().max(120).optional(), confirmedEmail: z.string().email().optional(),
  confirmedPhone: z.string().max(40).optional(), preferredContact: z.string().max(20).optional(),
  timezone: z.string().max(60).optional(), availability: z.string().max(300).optional(),
  writtenStatement: z.string().max(4000).optional(), shareStatement: z.boolean().optional(),
  privateFeedback: z.string().max(4000).optional(), sharePrivateFeedback: z.boolean().optional(),
  signatureName: z.string().max(120).optional(),
  consents: z.record(z.boolean()).optional(),
  declineReason: z.string().max(500).optional(),
  bookingKind: z.enum(["fill_together", "employer_call"]).optional(), candidatePresent: z.boolean().optional(),
  startsAt: z.string().optional(),
});
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!rateLimit(`referee:${token.slice(0, 12)}`, 60, 60000)) return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  const found = await load(token);
  if (!found) return NextResponse.json({ error: "invalid" }, { status: 404 });
  if (found.t.expired) return NextResponse.json({ error: "expired" }, { status: 410 });
  const parsed = bodySchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Check the form and try again." }, { status: 400 });
  const b = parsed.data; const { referee } = found;

  if (b.action === "request_edit_link") {
    if (referee.status !== "completed" || !referee.response?.submittedAt)
      return NextResponse.json({ error: "Complete your reference first — then we can email your receipt and edit link." }, { status: 400 });
    const to = referee.response.confirmedEmail || referee.email;
    await issueEditLinkAndReceipt({ refereeId: referee.id, packetId: referee.packetId, toEmail: to,
      candidate: referee.packet.owner.name ?? referee.packet.owner.email,
      employer: referee.packet.employerName, role: referee.packet.roleTitle,
      summary: { candidate: referee.packet.owner.name ?? "", employer: referee.packet.employerName,
        role: referee.packet.roleTitle, ...referee.response } });
    return NextResponse.json({ ok: true, emailedTo: to });
  }
  if (b.action === "decline") {
    await db.referee.update({ where: { id: referee.id }, data: { status: "declined", declineReason: b.declineReason || null } });
    await db.activity.create({ data: { packetId: referee.packetId, message: `${referee.name} declined — activate a backup` } });
    return NextResponse.json({ ok: true, status: "declined" });
  }
  if (b.action === "book") {
    if (!b.bookingKind || !b.startsAt) return NextResponse.json({ error: "Pick a time." }, { status: 400 });
    if (b.bookingKind === "fill_together") {
      await db.consent.create({ data: { refereeId: referee.id, scope: "candidate_present",
        granted: !!b.candidatePresent, employerName: referee.packet.employerName,
        roleTitle: referee.packet.roleTitle, expiresAt: new Date(Date.now() + 90 * 86400000) } });
    }
    const booking = await db.booking.create({ data: { refereeId: referee.id, kind: b.bookingKind,
      startsAt: new Date(b.startsAt), timezone: b.timezone ?? "America/Toronto" } });
    const t = templates.bookingConfirmed({ kind: b.bookingKind, when: booking.startsAt.toLocaleString(), timezone: booking.timezone });
    await sendEmail({ to: referee.email, subject: t.subject, text: t.text, html: t.html, template: "booking_confirmed", refereeId: referee.id });
    await db.activity.create({ data: { packetId: referee.packetId, message: `${referee.name} booked ${b.bookingKind === "fill_together" ? "a fill-together" : "an employer"} call` } });
    return NextResponse.json({ ok: true, booking });
  }
  if (b.action === "submit" && (!b.consents?.be_reference || !b.consents?.share_contact)) {
    return NextResponse.json({ error: "Consent to be a reference and share contact details is required to submit." }, { status: 400 });
  }
  // autosave / submit share the response upsert
  const answers = b.answers ?? {};
  const wouldWorkAgain = typeof answers.wouldWorkAgain === "string" ? answers.wouldWorkAgain : undefined;
  const data = {
    style: b.style ?? "quick", answers: JSON.stringify(answers),
    confirmedName: b.confirmedName, confirmedTitle: b.confirmedTitle, confirmedCompany: b.confirmedCompany,
    confirmedEmail: b.confirmedEmail, confirmedPhone: b.confirmedPhone || null,
    preferredContact: b.preferredContact, timezone: b.timezone, availability: b.availability,
    writtenStatement: b.writtenStatement, shareStatement: b.shareStatement ?? false,
    privateFeedback: b.privateFeedback, sharePrivateFeedback: b.sharePrivateFeedback ?? false,
    wouldWorkAgain, signatureName: b.signatureName,
    submittedAt: b.action === "submit" ? new Date() : referee.response?.submittedAt ?? null,
  };
  await db.response.upsert({ where: { refereeId: referee.id }, create: { refereeId: referee.id, ...data }, update: data });
  if (b.action === "submit") {
    const consents = b.consents ?? {};
    for (const [scope, granted] of Object.entries(consents)) {
      await db.consent.create({ data: { refereeId: referee.id, scope, granted: !!granted,
        employerName: referee.packet.employerName, roleTitle: referee.packet.roleTitle,
        expiresAt: new Date(Date.now() + 90 * 86400000) } });
    }
    await db.referee.update({ where: { id: referee.id }, data: { status: "completed",
      name: b.confirmedName || referee.name, title: b.confirmedTitle || referee.title,
      company: b.confirmedCompany || referee.company, phone: b.confirmedPhone || referee.phone } });
    await db.activity.create({ data: { packetId: referee.packetId, message: `${referee.name} completed their reference` } });
    const t = templates.packetReady({ employer: referee.packet.employerName, link: appUrl(`/packets/${referee.packetId}`) });
    await sendEmail({ to: referee.packet.owner.email, subject: `${referee.name} completed their reference`, text: t.text, html: t.html, template: "referee_completed", refereeId: referee.id });
    const candidate = referee.packet.owner.name ?? referee.packet.owner.email;
    const editLink = await issueEditLinkAndReceipt({ refereeId: referee.id, packetId: referee.packetId,
      toEmail: b.confirmedEmail || referee.email, candidate,
      employer: referee.packet.employerName, role: referee.packet.roleTitle,
      summary: { candidate, employer: referee.packet.employerName, role: referee.packet.roleTitle,
        submittedAt: data.submittedAt, style: data.style, answers: data.answers,
        wouldWorkAgain: data.wouldWorkAgain, writtenStatement: data.writtenStatement,
        shareStatement: data.shareStatement, privateFeedback: data.privateFeedback,
        sharePrivateFeedback: data.sharePrivateFeedback, preferredContact: data.preferredContact,
        timezone: data.timezone, availability: data.availability } });
    return NextResponse.json({ ok: true, editLink });
  }
  return NextResponse.json({ ok: true });
}
