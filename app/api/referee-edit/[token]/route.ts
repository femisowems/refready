import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { findToken, appUrl } from "@/lib/tokens";
import { sendEmail, templates } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";
import { EDIT_TOKEN_PURPOSE, editConsentError } from "@/lib/receipt";
import { issueEditLinkAndReceipt } from "@/lib/edit-link";
import { editLockReason } from "@/lib/edit-window";
import { createHash } from "node:crypto";
import { currentUser } from "@/lib/auth";
import { canAuthorAct } from "@/lib/author-auth";

// Secure receipt/edit link for a reference who already submitted.
// Receipt viewing uses the hashed, expiring, revocable token; edit/withdraw/delete also require author sign-in (enforced in POST).
// Only this referee's own submission is ever returned.
async function load(raw: string) {
  const t = await findToken(raw, EDIT_TOKEN_PURPOSE);
  if (!t || !t.refereeId) return null;
  const referee = await db.referee.findUnique({ where: { id: t.refereeId },
    include: { packet: { include: { owner: true } }, response: true, bookings: true,
      consents: { orderBy: { grantedAt: "asc" },
        select: { scope: true, granted: true, grantedAt: true, revokedAt: true, expiresAt: true, employerName: true, roleTitle: true } } } });
  return referee ? { t, referee } : null;
}
async function deviceGate(req: Request, refereeId: string): Promise<boolean> {
  const ua = req.headers.get("user-agent") ?? "unknown";
  const hash = createHash("sha256").update(ua).digest("hex").slice(0, 16);
  const bound = await db.consent.findFirst({ where: { refereeId, scope: "edit_device" },
    orderBy: { grantedAt: "desc" } });
  if (!bound) {
    await db.consent.create({ data: { refereeId, scope: "edit_device", granted: true,
      employerName: hash, expiresAt: new Date(Date.now() + 30 * 86400000) } });
    return true;
  }
  return bound.employerName === hash;
}
export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const found = await load(token);
  if (!found) return NextResponse.json({ error: "invalid" }, { status: 404 });
  if (found.t.expired) return NextResponse.json({ error: "expired" }, { status: 410 });
  const { referee } = found;
  if (!(await deviceGate(req, referee.id)))
    return NextResponse.json({ error: "device_mismatch" }, { status: 403 });
  const viewedShare = await db.shareLink.findFirst({ where: { packetId: referee.packetId, viewCount: { gt: 0 } } });
  const versions = await db.emailEvent.count({ where: { refereeId: referee.id, template: "response_version" } });
  const user = await currentUser();
  return NextResponse.json({
    auth: { signedIn: !!user, email: user?.email ?? null,
      matches: canAuthorAct(user?.email, referee),
      authorEmail: referee.response?.confirmedEmail ?? referee.email },
    editLocked: editLockReason(referee.response?.submittedAt, !!viewedShare),
    version: versions + 1,
    candidate: referee.packet.owner.name ?? referee.packet.owner.email,
    employer: referee.packet.employerName, role: referee.packet.roleTitle, kind: referee.packet.kind,
    editExpiresAt: found.t.expiresAt,
    referee: { name: referee.name, email: referee.email, title: referee.title, company: referee.company, status: referee.status },
    response: referee.response, bookings: referee.bookings, consents: referee.consents,
  });
}

const bodySchema = z.object({
  action: z.enum(["update", "revoke_link", "withdraw_consent", "delete_submission", "request_unlock"]),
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
});
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!rateLimit(`referee-edit:${token.slice(0, 12)}`, 60, 60000))
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  const found = await load(token);
  if (!found) return NextResponse.json({ error: "invalid" }, { status: 404 });
  if (found.t.expired) return NextResponse.json({ error: "expired" }, { status: 410 });
  const parsed = bodySchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Check the form and try again." }, { status: 400 });
  const b = parsed.data; const { referee } = found;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "auth_required",
    message: "Sign in as the reference author to make changes." }, { status: 401 });
  if (!canAuthorAct(user.email, referee)) return NextResponse.json({ error: "auth_mismatch",
    message: `You're signed in as ${user.email}, but this reference belongs to ${referee.response?.confirmedEmail ?? referee.email}. Switch accounts to make changes.` }, { status: 403 });
  if (!(await deviceGate(req, referee.id)))
    return NextResponse.json({ error: "This edit link is bound to the device that first opened it. Email yourself a fresh link from your original invite." }, { status: 403 });
  const candidate = referee.packet.owner.name ?? referee.packet.owner.email;

  if (b.action === "revoke_link") {
    await db.capabilityToken.update({ where: { id: found.t.id }, data: { revokedAt: new Date() } });
    return NextResponse.json({ ok: true, revoked: true });
  }
  if (b.action === "withdraw_consent") {
    await db.consent.updateMany({ where: { refereeId: referee.id, granted: true, revokedAt: null },
      data: { revokedAt: new Date() } });
    await db.activity.create({ data: { packetId: referee.packetId,
      message: `${referee.name} withdrew consent — sharing stopped` } });
    const t = templates.referenceUpdated({ referee: referee.name, employer: referee.packet.employerName,
      link: appUrl(`/packets/${referee.packetId}`) });
    await sendEmail({ to: referee.packet.owner.email, subject: `${referee.name} withdrew reference consent`,
      text: t.text, html: t.html, template: "consent_withdrawn", refereeId: referee.id });
    return NextResponse.json({ ok: true, withdrawn: true });
  }
  if (b.action === "delete_submission") {
    await db.response.deleteMany({ where: { refereeId: referee.id } });
    await db.consent.deleteMany({ where: { refereeId: referee.id } });
    await db.referee.update({ where: { id: referee.id }, data: { status: "withdrawn" } });
    await db.capabilityToken.updateMany({ where: { refereeId: referee.id, purpose: EDIT_TOKEN_PURPOSE, revokedAt: null },
      data: { revokedAt: new Date() } });
    await db.activity.create({ data: { packetId: referee.packetId,
      message: `${referee.name} withdrew their submission` } });
    const t = templates.referenceUpdated({ referee: referee.name, employer: referee.packet.employerName,
      link: appUrl(`/packets/${referee.packetId}`) });
    await sendEmail({ to: referee.packet.owner.email, subject: `${referee.name} withdrew their submission`,
      text: t.text, html: t.html, template: "submission_withdrawn", refereeId: referee.id });
    return NextResponse.json({ ok: true, deleted: true });
  }
  if (b.action === "request_unlock") {
    await db.activity.create({ data: { packetId: referee.packetId,
      message: `${referee.name} requested an edit unlock` } });
    const t = templates.referenceUpdated({ referee: referee.name, employer: referee.packet.employerName,
      link: appUrl(`/packets/${referee.packetId}`) });
    await sendEmail({ to: referee.packet.owner.email, subject: `${referee.name} requested an edit unlock`,
      text: t.text, html: t.html, template: "edit_unlock_request", refereeId: referee.id });
    return NextResponse.json({ ok: true, requested: true });
  }
  // update
  const consentError = editConsentError(b.consents);
  if (consentError) return NextResponse.json({ error: consentError }, { status: 400 });
  if (!referee.response?.submittedAt)
    return NextResponse.json({ error: "No submitted reference to edit yet." }, { status: 400 });
  const viewedShare = await db.shareLink.findFirst({ where: { packetId: referee.packetId, viewCount: { gt: 0 } } });
  const lock = editLockReason(referee.response.submittedAt, !!viewedShare);
  if (lock) return NextResponse.json({ error: lock }, { status: 423 });
  // Snapshot prior version (author-only record; candidate UI redacts detail).
  await db.emailEvent.create({ data: { toEmail: referee.email, template: "response_version",
    provider: "internal", status: "snapshot", refereeId: referee.id,
    detail: JSON.stringify({ at: new Date().toISOString(), response: referee.response }) } });
  const answers = b.answers ?? {};
  const data = {
    style: b.style ?? referee.response.style, answers: JSON.stringify(answers),
    confirmedName: b.confirmedName, confirmedTitle: b.confirmedTitle, confirmedCompany: b.confirmedCompany,
    confirmedEmail: b.confirmedEmail, confirmedPhone: b.confirmedPhone || null,
    preferredContact: b.preferredContact, timezone: b.timezone, availability: b.availability,
    writtenStatement: b.writtenStatement, shareStatement: b.shareStatement ?? false,
    privateFeedback: b.privateFeedback, sharePrivateFeedback: b.sharePrivateFeedback ?? false,
    wouldWorkAgain: typeof answers.wouldWorkAgain === "string" ? answers.wouldWorkAgain : referee.response.wouldWorkAgain,
    signatureName: b.signatureName || referee.response.signatureName,
    submittedAt: referee.response.submittedAt, // original submission time preserved
  };
  const saved = await db.response.update({ where: { refereeId: referee.id }, data });
  for (const [scope, granted] of Object.entries(b.consents ?? {})) {
    await db.consent.create({ data: { refereeId: referee.id, scope, granted: !!granted,
      employerName: referee.packet.employerName, roleTitle: referee.packet.roleTitle,
      expiresAt: new Date(Date.now() + 90 * 86400000) } });
  }
  await db.referee.update({ where: { id: referee.id }, data: { status: "completed",
    name: b.confirmedName || referee.name, title: b.confirmedTitle || referee.title,
    company: b.confirmedCompany || referee.company, phone: b.confirmedPhone || referee.phone } });
  const viewed = await db.shareLink.findFirst({ where: { packetId: referee.packetId, viewCount: { gt: 0 } } });
  const priorUpdates = await db.activity.count({ where: { packetId: referee.packetId,
    message: { contains: "updated their reference" } } });
  await db.activity.create({ data: { packetId: referee.packetId,
    message: `${referee.name} updated their reference (version ${priorUpdates + 2}, ${new Date().toISOString()}${viewed ? ", after the employer packet was viewed" : ""})` } });
  const t = templates.referenceUpdated({ referee: referee.name, employer: referee.packet.employerName,
    link: appUrl(`/packets/${referee.packetId}`) });
  await sendEmail({ to: referee.packet.owner.email, subject: t.subject, text: t.text, html: t.html,
    template: "reference_updated", refereeId: referee.id });
  // Fresh receipt + rotated edit link (old link stops working).
  const editLink = await issueEditLinkAndReceipt({ refereeId: referee.id, packetId: referee.packetId,
    toEmail: b.confirmedEmail || referee.email, candidate,
    employer: referee.packet.employerName, role: referee.packet.roleTitle, updated: true,
    summary: { candidate, employer: referee.packet.employerName, role: referee.packet.roleTitle, ...saved } });
  return NextResponse.json({ ok: true, editLink, updatedAt: saved.updatedAt });
}
