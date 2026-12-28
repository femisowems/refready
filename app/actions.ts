"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { currentUser, destroySession } from "@/lib/auth";
import { createToken, appUrl } from "@/lib/tokens";
import { sendEmail, templates } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";
import { NUDGE_COOLDOWN_MS, NUDGE_MAX, nudgeCooldownUntil } from "@/lib/nudge";
import { deadlineValid, inviteDays } from "@/lib/archive";
import { legacyArchivedShareIds, userNote } from "@/lib/share-archive";

async function requireUser() { const u = await currentUser(); if (!u) redirect("/login"); return u; }
const s = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

export async function createPacket(fd: FormData) {
  const user = await requireUser();
  const data = z.object({ employerName: z.string().min(1).max(160), roleTitle: z.string().min(1).max(160),
    requiredCount: z.coerce.number().int().min(1).max(5), deadline: z.string().optional(), kind: z.string().optional() })
    .parse({ employerName: s(fd, "employerName"), roleTitle: s(fd, "roleTitle"), requiredCount: s(fd, "requiredCount") || 2, deadline: s(fd, "deadline"), kind: s(fd, "kind") });
  if (data.deadline && !deadlineValid(new Date(data.deadline))) redirect("/dashboard?error=deadline90");
  const packet = await db.packet.create({ data: { ownerId: user.id, employerName: data.employerName, roleTitle: data.roleTitle,
    requiredCount: data.requiredCount, deadline: data.deadline ? new Date(data.deadline) : null,
    kind: data.kind === "self_request" ? "self_request" : "candidate" } });
  await db.activity.create({ data: { packetId: packet.id, message: `Packet created for ${data.employerName}` } });
  redirect(`/packets/${packet.id}`);
}

export async function inviteReferee(packetId: string, refereeId: string) {
  const referee = await db.referee.findUnique({ where: { id: refereeId }, include: { packet: { include: { owner: true } } } });
  if (!referee) return;
  if (!rateLimit(`invite:${referee.email}`, 10, 3600000)) return;
  const raw = await createToken({ purpose: "referee_invite", refereeId, packetId, days: inviteDays(referee.packet.deadline), email: referee.email });
  const link = appUrl(`/r/${raw}`);
  const t = templates.refereeInvite({ candidate: referee.packet.owner.name ?? referee.packet.owner.email,
    employer: referee.packet.employerName, role: referee.packet.roleTitle, link, note: referee.personalNote ?? undefined });
  await sendEmail({ to: referee.email, subject: t.subject, text: t.text, html: t.html, template: "referee_invite", refereeId });
  await db.referee.update({ where: { id: refereeId }, data: { inviteSentAt: new Date(), status: referee.status === "completed" ? "completed" : "invited" } });
  await db.activity.create({ data: { packetId, message: `Invite sent to ${referee.name}` } });
}

export async function addReferee(fd: FormData) {
  const user = await requireUser();
  const packetId = s(fd, "packetId");
  const packet = await db.packet.findFirst({ where: { id: packetId, ownerId: user.id } });
  if (!packet) redirect("/dashboard");
  const data = z.object({ name: z.string().min(1).max(120), email: z.string().email(), phone: z.string().max(40).optional(),
    title: z.string().max(120).optional(), company: z.string().max(120).optional(), relationship: z.string().max(160).optional(),
    slot: z.enum(["primary", "backup"]), personalNote: z.string().max(1000).optional() })
    .parse({ name: s(fd, "name"), email: s(fd, "email").toLowerCase(), phone: s(fd, "phone"), title: s(fd, "title"),
      company: s(fd, "company"), relationship: s(fd, "relationship"), slot: s(fd, "slot") || "primary", personalNote: s(fd, "personalNote") });
  const referee = await db.referee.create({ data: { packetId, ...data, phone: data.phone || null } });
  if (s(fd, "sendNow") !== "no") await inviteReferee(packetId, referee.id);
  revalidatePath(`/packets/${packetId}`); redirect(`/packets/${packetId}`);
}

export interface NudgeState { status: "idle" | "sent" | "cooldown" | "capped" | "error"; message: string }
export async function nudgeReferee(_prev: NudgeState, fd: FormData): Promise<NudgeState> {
  const user = await requireUser();
  const referee = await db.referee.findFirst({ where: { id: s(fd, "refereeId"), packet: { ownerId: user.id } }, include: { packet: true } });
  if (!referee) return { status: "error", message: "Reference not found." };
  if (referee.nudgeCount >= NUDGE_MAX) return { status: "capped",
    message: `Nudge limit reached (${NUDGE_MAX} of ${NUDGE_MAX}) — try activating your backup. No email sent.` };
  // Atomic claim: only one nudge per 24h, even under repeated clicks.
  const cutoff = new Date(Date.now() - NUDGE_COOLDOWN_MS);
  const claim = await db.referee.updateMany({
    where: { id: referee.id, nudgeCount: { lt: NUDGE_MAX }, OR: [{ lastNudgeAt: null }, { lastNudgeAt: { lt: cutoff } }] },
    data: { lastNudgeAt: new Date(), nudgeCount: { increment: 1 } } });
  if (claim.count === 0) {
    const until = nudgeCooldownUntil(referee.lastNudgeAt);
    return { status: "cooldown",
      message: `Already nudged recently — next nudge available ${until?.toLocaleString() ?? "tomorrow"}. No email sent.` };
  }
  const raw = await createToken({ purpose: "referee_invite", refereeId: referee.id, packetId: referee.packetId, days: inviteDays(referee.packet.deadline), email: referee.email });
  const t = templates.reminder({ candidate: user.name ?? user.email, employer: referee.packet.employerName, link: appUrl(`/r/${raw}`) });
  await sendEmail({ to: referee.email, subject: t.subject, text: t.text, html: t.html, template: "reminder", refereeId: referee.id });
  await db.activity.create({ data: { packetId: referee.packetId, message: `Nudge sent to ${referee.name}` } });
  revalidatePath(`/packets/${referee.packetId}`); revalidatePath("/ask");
  return { status: "sent", message: `Reminder emailed to ${referee.name}.` };
}

export async function activateBackup(fd: FormData) {
  const user = await requireUser();
  const backup = await db.referee.findFirst({ where: { id: s(fd, "refereeId"), slot: "backup", packet: { ownerId: user.id } } });
  if (!backup) return;
  const quietPrimary = await db.referee.findFirst({ where: { packetId: backup.packetId, slot: "primary", status: { in: ["quiet", "invited", "opened", "bounced", "declined"] } }, orderBy: { createdAt: "desc" } });
  await db.referee.update({ where: { id: backup.id }, data: { slot: "primary" } });
  if (quietPrimary) await db.referee.update({ where: { id: quietPrimary.id }, data: { slot: "backup" } });
  await db.activity.create({ data: { packetId: backup.packetId, message: `${backup.name} activated as primary` } });
  revalidatePath(`/packets/${backup.packetId}`);
}

export async function archiveReferee(fd: FormData) {
  const user = await requireUser();
  const r = await db.referee.findFirst({ where: { id: s(fd, "refereeId"), packet: { ownerId: user.id } } });
  if (!r) return;
  await db.referee.update({ where: { id: r.id }, data: { slot: r.slot === "archived" ? "backup" : "archived" } });
  revalidatePath(`/packets/${r.packetId}`);
}

export async function createShare(fd: FormData) {
  const user = await requireUser();
  const packetId = s(fd, "packetId");
  const packet = await db.packet.findFirst({ where: { id: packetId, ownerId: user.id } });
  if (!packet) return;
  const days = Math.min(30, Math.max(1, Number(s(fd, "days") || 14)));
  const recipientEmail = s(fd, "recipientEmail").toLowerCase() || null;
  const replaceShareId = s(fd, "replaceShareId");
  const mode = s(fd, "mode"); // replace | another
  const activeSame = recipientEmail ? await db.shareLink.findMany({
    where: { packetId, recipientEmail, revokedAt: null, expiresAt: { gt: new Date() } } }) : [];
  if (activeSame.length && !replaceShareId && mode !== "replace" && mode !== "another") {
    const q = new URLSearchParams({ shareWarn: recipientEmail ?? "",
      recipientName: s(fd, "recipientName"), days: String(days),
      showBackup: s(fd, "showBackup") });
    redirect(`/packets/${packetId}?${q}`);
  }
  const share = await db.$transaction(async (tx) => {
    const toRevoke = replaceShareId
      ? await tx.shareLink.findMany({ where: { id: replaceShareId, packetId, revokedAt: null } })
      : mode === "replace" ? activeSame : [];
    for (const old of toRevoke) {
      await tx.shareLink.update({ where: { id: old.id }, data: { revokedAt: new Date() } });
      await tx.capabilityToken.updateMany({ where: { shareLinkId: old.id },
        data: { revokedAt: new Date() } });
    }
    return tx.shareLink.create({ data: { packetId, recipientName: s(fd, "recipientName") || null,
      recipientEmail, showBackup: s(fd, "showBackup") === "on",
      expiresAt: new Date(Date.now() + days * 86400000) } });
  });
  const raw = await createToken({ purpose: "packet_share", packetId, shareLinkId: share.id, days });
  await db.packet.update({ where: { id: packetId }, data: { status: "shared" } });
  await db.activity.create({ data: { packetId,
    message: `Share link created (${days} days)${replaceShareId || mode === "replace" ? " — replaced previous link" : ""}` } });
  redirect(`/packets/${packetId}?share=${encodeURIComponent(appUrl(`/packet/${raw}`))}&shareId=${share.id}`);
}
export async function revokeShare(fd: FormData) {
  const user = await requireUser();
  const share = await db.shareLink.findFirst({ where: { id: s(fd, "shareId"), packet: { ownerId: user.id } } });
  if (!share) return;
  await db.shareLink.update({ where: { id: share.id }, data: { revokedAt: new Date() } });
  await db.capabilityToken.updateMany({ where: { shareLinkId: share.id }, data: { revokedAt: new Date() } });
  revalidatePath(`/packets/${share.packetId}`); revalidatePath("/share");
}

// Employer asks candidate / People Ops on behalf. Creates request + candidate
// link + employer progress link; emails the candidate (console in dev).
export async function createEmployerRequest(fd: FormData) {
  const kind = s(fd, "kind") === "people_ops" ? "people_ops" : "employer_asks";
  const data = z.object({ employerName: z.string().min(1).max(160), employerEmail: z.string().email(),
    candidateName: z.string().min(1).max(120), candidateEmail: z.string().email(), roleTitle: z.string().min(1).max(160),
    requiredCount: z.coerce.number().int().min(1).max(5), deadline: z.string().optional(), note: z.string().max(1000).optional() })
    .parse({ employerName: s(fd, "employerName"), employerEmail: s(fd, "employerEmail").toLowerCase(),
      candidateName: s(fd, "candidateName"), candidateEmail: s(fd, "candidateEmail").toLowerCase(),
      roleTitle: s(fd, "roleTitle"), requiredCount: s(fd, "requiredCount") || 2, deadline: s(fd, "deadline"), note: s(fd, "note") });
  if (!rateLimit(`employer:${data.employerEmail}`, 10, 3600000)) redirect("/employer/new?error=rate");
  if (data.deadline && !deadlineValid(new Date(data.deadline))) redirect("/employer/new?error=deadline90");
  const customQuestions = [s(fd, "customQ1"), s(fd, "customQ2"), s(fd, "customQ3")].map((q) => q.trim().slice(0, 200)).filter(Boolean);
  const reqRow = await db.employerRequest.create({ data: { kind, ...data,
    note: JSON.stringify({ note: data.note ?? "", customQuestions }),
    deadline: data.deadline ? new Date(data.deadline) : null } });
  const candidateRaw = await createToken({ purpose: kind === "people_ops" ? "people_ops_consent" : "employer_candidate", employerRequestId: reqRow.id, days: 21, email: data.candidateEmail });
  const progressRaw = await createToken({ purpose: "employer_progress", employerRequestId: reqRow.id, days: 30, email: data.employerEmail });
  const candidateLink = appUrl(`/employer/request/${candidateRaw}`);
  const t = templates.employerRequest({ employer: data.employerName, role: data.roleTitle, link: candidateLink, required: data.requiredCount });
  await sendEmail({ to: data.candidateEmail, subject: t.subject, text: t.text, html: t.html, template: "employer_request" });
  redirect(`/employer/new?sent=1&candidate=${encodeURIComponent(candidateLink)}&progress=${encodeURIComponent(appUrl(`/employer/request/${progressRaw}`))}`);
}

export async function deleteAccount(fd: FormData) {
  const user = await requireUser();
  if (s(fd, "confirm") !== "DELETE") redirect("/settings?error=confirm");
  await db.user.delete({ where: { id: user.id } });
  await destroySession();
  redirect("/?deleted=1");
}
export async function updateProfile(fd: FormData) {
  const user = await requireUser();
  await db.user.update({ where: { id: user.id }, data: { name: s(fd, "name") || null, headline: s(fd, "headline") || null, timezone: s(fd, "timezone") || user.timezone } });
  revalidatePath("/settings"); redirect("/settings?saved=1");
}

export async function revokeConsent(fd: FormData) {
  const user = await requireUser();
  const consent = await db.consent.findFirst({
    where: { id: s(fd, "consentId"), referee: { packet: { ownerId: user.id } } },
    include: { referee: true },
  });
  if (!consent || consent.revokedAt) return;
  await db.consent.update({ where: { id: consent.id }, data: { revokedAt: new Date() } });
  await db.activity.create({
    data: { packetId: consent.referee.packetId, message: `Consent revoked: ${consent.referee.name} (${consent.scope.replaceAll("_", " ")})` },
  });
  revalidatePath("/settings");
}

// Bench reuse: copy a completed reference into another packet and email the
// author to re-confirm consent for the new employer/role. Never silently
// re-shares the old response; stale (>90d) references get a refresh prompt.
export async function reuseReferee(fd: FormData) {
  const user = await requireUser();
  const packetId = s(fd, "packetId"); const sourceId = s(fd, "sourceRefereeId");
  const packet = await db.packet.findFirst({ where: { id: packetId, ownerId: user.id } });
  const source = await db.referee.findFirst({
    where: { id: sourceId, packet: { ownerId: user.id }, status: "completed" },
    include: { response: true } });
  if (!packet || !source) return;
  const stale = source.response?.submittedAt
    && Date.now() - source.response.submittedAt.getTime() > 90 * 86400000;
  const referee = await db.referee.create({ data: { packetId, name: source.name,
    email: source.response?.confirmedEmail ?? source.email,
    phone: source.response?.confirmedPhone ?? source.phone,
    title: source.response?.confirmedTitle ?? source.title,
    company: source.response?.confirmedCompany ?? source.company,
    relationship: source.relationship, slot: s(fd, "slot") === "backup" ? "backup" : "primary",
    status: "invited", inviteSentAt: new Date() } });
  const raw = await createToken({ purpose: "referee_invite", refereeId: referee.id,
    packetId, days: inviteDays(packet.deadline), email: referee.email });
  const t = templates.refereeInvite({ candidate: user.name ?? user.email, employer: packet.employerName,
    role: packet.roleTitle, link: appUrl(`/r/${raw}`) });
  await sendEmail({ to: referee.email,
    subject: `Re-confirm your reference for ${user.name ?? "your candidate"}?`,
    text: `${stale ? "Your last reference is over 90 days old, so a quick refresh helps. " : ""}Please re-confirm consent for ${packet.employerName} (${packet.roleTitle}) — nothing is shared until you do.\n\n${t.text}`,
    html: t.html, template: "bench_reuse", refereeId: referee.id });
  await db.activity.create({ data: { packetId,
    message: `${source.name} reused from bench — consent re-confirmation emailed${stale ? " (stale, refresh requested)" : ""}` } });
  revalidatePath(`/packets/${packetId}`);
}

// Try again after auto-archive: fresh invite cycle, fresh consent + nudge
// count, history (activity/email events) retained.
export async function retryReferee(fd: FormData) {
  const user = await requireUser();
  const referee = await db.referee.findFirst({ where: { id: s(fd, "refereeId"),
    packet: { ownerId: user.id } }, include: { packet: true } });
  if (!referee || referee.status !== "archived") return;
  await db.referee.update({ where: { id: referee.id }, data: { status: "invited",
    slot: referee.slot === "archived" ? "primary" : referee.slot,
    inviteSentAt: new Date(), openedAt: null, lastNudgeAt: null, nudgeCount: 0,
    declineReason: null } });
  await db.activity.create({ data: { packetId: referee.packetId,
    message: `Fresh invite cycle started for ${referee.name} (try again)` } });
  await inviteReferee(referee.packetId, referee.id);
  revalidatePath(`/packets/${referee.packetId}`);
}

// Archive a share link (history retained, never deleted). Archiving an
// active link revokes it first; restore only un-hides it. Metadata lives in
// internal EmailEvent records, never in user-visible notes.
export async function archiveShare(fd: FormData) {
  const user = await requireUser();
  const share = await db.shareLink.findFirst({ where: { id: s(fd, "shareId"),
    packet: { ownerId: user.id } }, include: { packet: true } });
  if (!share) return;
  const archived = s(fd, "archived") !== "0";
  if (archived && !share.revokedAt && share.expiresAt > new Date()) {
    await db.shareLink.update({ where: { id: share.id }, data: { revokedAt: new Date() } });
    await db.capabilityToken.updateMany({ where: { shareLinkId: share.id },
      data: { revokedAt: new Date() } });
  }
  // Migrate legacy JSON-in-note ids, then restore/blank the user note.
  for (const legacyId of legacyArchivedShareIds(share.packet.note)) {
    if (legacyId !== share.id) await db.emailEvent.create({ data: {
      toEmail: user.email, template: "share_archived", provider: "internal",
      status: "archived", detail: legacyId } });
  }
  if (legacyArchivedShareIds(share.packet.note).length || userNote(share.packet.note) !== share.packet.note)
    await db.packet.update({ where: { id: share.packetId },
      data: { note: userNote(share.packet.note) } });
  await db.emailEvent.create({ data: { toEmail: user.email,
    template: archived ? "share_archived" : "share_restored", provider: "internal",
    status: archived ? "archived" : "restored", detail: share.id } });
  await db.activity.create({ data: { packetId: share.packetId,
    message: archived ? "Share link archived" : "Share link restored from archive" } });
  revalidatePath(`/packets/${share.packetId}`); revalidatePath("/share");
}
