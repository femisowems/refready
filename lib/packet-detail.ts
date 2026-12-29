// Pure helpers for packet / reference detail pages. Unit-tested.
import { deriveQuiet, readyCount } from "./domain";
import { QUICK_QUESTIONS, WRITTEN_QUESTIONS } from "./questions";

export function readinessPercent(ready: number, required: number): number {
  if (required <= 0) return 100;
  return Math.min(100, Math.round((ready / required) * 100));
}
export function deadlineLabel(deadline: Date | null, now = new Date()): string {
  if (!deadline) return "No deadline set";
  const days = Math.ceil((deadline.getTime() - now.getTime()) / 86400000);
  const date = deadline.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  if (days < 0) return `Overdue by ${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"} · ${date}`;
  if (days === 0) return `Due today · ${date}`;
  if (days === 1) return `Due tomorrow · ${date}`;
  return `${days} days left · ${date}`;
}
export function relativeTime(date: Date | null | undefined, now = new Date()): string {
  if (!date) return "—";
  const mins = Math.round((now.getTime() - date.getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}
export function fmtDateTime(date: Date | null | undefined, timeZone = "America/Toronto"): string {
  if (!date) return "—";
  try {
    return date.toLocaleString("en-CA", { month: "short", day: "numeric", year: "numeric",
      hour: "numeric", minute: "2-digit", timeZone, timeZoneName: "short" });
  } catch {
    return date.toLocaleString("en-CA", { month: "short", day: "numeric", year: "numeric",
      hour: "numeric", minute: "2-digit", timeZone: "America/Toronto", timeZoneName: "short" });
  }
}
export const KIND_LABEL: Record<string, string> = {
  candidate: "Candidate packet", self_request: "Self-request",
  employer_request: "Employer asked you", people_ops: "People Ops",
};
export const CONSENT_LABEL: Record<string, string> = {
  be_reference: "Be a reference", share_contact: "Share contact details",
  employer_contact: "Employer may contact them", keep_on_bench: "Keep on bench for later",
  share_private_feedback: "Share private feedback",
  public_to_candidate: "Public — candidate may read this",
};
export function shareStatus(x: { revokedAt: Date | null; expiresAt: Date }, now = new Date()): "Active" | "Expired" | "Revoked" {
  if (x.revokedAt) return "Revoked";
  return x.expiresAt > now ? "Active" : "Expired";
}
export function fmtDay(date: Date, timeZone = "America/Toronto"): string {
  return date.toLocaleDateString("en-CA", { month: "short", day: "numeric", year: "numeric", timeZone });
}
/** One-line share-link meta: each date appears once. */
export function shareMetaLine(x: { createdAt: Date; expiresAt: Date; revokedAt: Date | null;
  viewCount: number; lastViewedAt: Date | null }, now = new Date()): string {
  const parts = [`Created ${fmtDay(x.createdAt)}`];
  if (x.revokedAt) parts.push(`Revoked ${fmtDay(x.revokedAt)}`);
  else if (x.expiresAt <= now) parts.push(`Expired ${fmtDay(x.expiresAt)}`);
  else {
    const days = Math.max(0, Math.ceil((x.expiresAt.getTime() - now.getTime()) / 86400000));
    parts.push(`Expires in ${days}d (${fmtDay(x.expiresAt)})`);
  }
  parts.push(`${x.viewCount} view${x.viewCount === 1 ? "" : "s"}`);
  if (x.lastViewedAt) parts.push(`last viewed ${relativeTime(x.lastViewedAt, now)}`);
  return parts.join(" · ");
}
export interface NextActionRef {
  name: string; slot: string; status: string;
  openedAt?: Date | null; inviteSentAt?: Date | null;
}
export function nextBestAction(
  referees: NextActionRef[], required: number, deadline: Date | null, hasActiveShare: boolean, now = new Date(),
): { title: string; detail: string } {
  const primaries = referees.filter((r) => r.slot === "primary");
  const backup = referees.find((r) => r.slot === "backup");
  const bounced = primaries.find((r) => r.status === "bounced");
  if (bounced) return { title: `Fix ${bounced.name}'s email`, detail: "Their invite bounced — check the address, or activate your backup so the packet keeps moving." };
  const declined = primaries.find((r) => r.status === "declined");
  if (declined) return { title: `${declined.name} declined`, detail: backup ? "Activate your backup as primary, or add another reference." : "Add another primary — and a backup, so one decline can't stall you." };
  if (primaries.length < required) return { title: "Add your primaries", detail: `${primaries.length} of ${required} primaries added. Add the rest, plus a backup.` };
  const quiet = primaries.find((r) => deriveQuiet(r.status, r.openedAt ?? r.inviteSentAt ?? null, now) === "quiet");
  if (quiet) return { title: `Nudge ${quiet.name}`, detail: backup && ["consented", "completed"].includes(backup.status)
    ? "They've gone quiet for 3+ days. A nudge helps — your backup is ready if needed."
    : "They've gone quiet for 3+ days. A gentle nudge usually does it." };
  const waiting = primaries.find((r) => !["completed", "declined"].includes(r.status));
  if (waiting) {
    const due = deadline ? ` Deadline: ${deadlineLabel(deadline, now).toLowerCase()}.` : "";
    return { title: `Waiting on ${waiting.name}`, detail: `Invite is with them — no action needed yet.${due}` };
  }
  if (readyCount(referees as never[]) >= required && !hasActiveShare)
    return { title: "Packet ready — share it", detail: "All primaries completed. Create an expiring share link for the employer." };
  if (hasActiveShare) return { title: "Shared and tracking", detail: "An active share link is out. Watch views below; revoke anytime." };
  return { title: "Keep going", detail: "Add references and they'll appear here with live status." };
}
export interface AnswerRow { question: string; answer: string }
export function parseAnswers(style: string, raw: string | null | undefined): AnswerRow[] {
  if (!raw) return [];
  let obj: Record<string, unknown>;
  try { obj = JSON.parse(raw) as Record<string, unknown>; } catch { return []; }
  const qs = style === "written" ? WRITTEN_QUESTIONS : QUICK_QUESTIONS;
  const known = new Set<string>(qs.map((q) => q.id));
  const rows: AnswerRow[] = [];
  for (const q of qs) {
    const v = obj[q.id];
    if (v === undefined || v === null || v === "") continue;
    rows.push({ question: q.q, answer: Array.isArray(v) ? v.join(", ") : String(v) });
  }
  const customQs = Array.isArray(obj._customQuestions) ? obj._customQuestions.map(String) : [];
  for (const [k, v] of Object.entries(obj)) {
    if (known.has(k) || v === null || v === "" || k === "_customQuestions" || k === "linkedinUrl") continue;
    const m = k.match(/^custom_(\d)$/);
    rows.push({ question: m ? (customQs[Number(m[1])] ?? k) : k,
      answer: Array.isArray(v) ? v.join(", ") : String(v) });
  }
  return rows;
}
export function parseStrengths(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try { const v = JSON.parse(raw); return Array.isArray(v) ? v.map(String) : []; }
  catch { return raw.split(",").map((s) => s.trim()).filter(Boolean); }
}
export interface TimelineEvent { at: Date; label: string; detail?: string }
export function referenceTimeline(r: {
  createdAt: Date; inviteSentAt: Date | null; openedAt: Date | null;
  lastNudgeAt: Date | null; nudgeCount: number; status: string; declineReason: string | null;
  consents: { scope: string; granted: boolean; grantedAt: Date; revokedAt: Date | null }[];
  response: { submittedAt: Date | null } | null;
  bookings: { kind: string; startsAt: Date; status: string; createdAt: Date }[];
  emailEvents: { template: string; status: string; detail: string | null; createdAt: Date }[];
}): TimelineEvent[] {
  const ev: TimelineEvent[] = [{ at: r.createdAt, label: "Added to packet" }];
  if (r.inviteSentAt) ev.push({ at: r.inviteSentAt, label: "Invite sent" });
  if (r.openedAt) ev.push({ at: r.openedAt, label: "Opened the invite" });
  if (r.lastNudgeAt) ev.push({ at: r.lastNudgeAt, label: `Last nudge sent (${r.nudgeCount} total)` });
  for (const c of r.consents) {
    ev.push({ at: c.grantedAt, label: c.granted ? `Consented: ${CONSENT_LABEL[c.scope] ?? c.scope}` : `Declined consent: ${CONSENT_LABEL[c.scope] ?? c.scope}` });
    if (c.revokedAt) ev.push({ at: c.revokedAt, label: `Consent revoked: ${CONSENT_LABEL[c.scope] ?? c.scope}` });
  }
  for (const b of r.bookings) ev.push({ at: b.createdAt, label: `${b.kind === "fill_together" ? "Fill-together" : "Employer"} call ${b.status}`, detail: fmtDateTime(b.startsAt) });
  for (const e of r.emailEvents) if (e.status !== "sent")
    ev.push({ at: e.createdAt, label: `Email ${e.status} (${e.template})`, detail: e.detail ?? undefined });
  if (r.response?.submittedAt) ev.push({ at: r.response.submittedAt, label: "Response submitted" });
  if (r.status === "declined") ev.push({ at: r.lastNudgeAt ?? r.openedAt ?? r.createdAt, label: "Declined" });
  return ev.sort((a, b) => a.at.getTime() - b.at.getTime());
}
