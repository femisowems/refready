// Framework-agnostic domain logic: statuses, readiness, consent rules.
// Unit-tested in tests/domain.test.ts. Keep extraction-friendly.

export const REFEREE_STATUSES = [
  "invited", "opened", "quiet", "bounced", "declined", "consented", "completed",
] as const;
export type RefereeStatus = (typeof REFEREE_STATUSES)[number];

export const STATUS_LABEL: Record<string, string> = {
  invited: "Invited", opened: "Opened", quiet: "Quiet", bounced: "Email bounced",
  declined: "Declined", consented: "Consented", completed: "Completed", withdrawn: "Withdrawn", archived: "Archived (no response in 14 days)",
};

export interface RefereeLike {
  slot: string; status: string;
  response?: { confirmedPhone?: string | null; submittedAt?: Date | string | null } | null;
  phone?: string | null;
}

/** A primary counts toward readiness only when completed. */
export function readyCount(referees: RefereeLike[]): number {
  return referees.filter((r) => r.slot === "primary" && r.status === "completed").length;
}
export function isPacketReady(referees: RefereeLike[], required: number): boolean {
  return readyCount(referees) >= required;
}
/** Quiet = invited/opened with no activity for >= 3 days. */
export function deriveQuiet(status: string, lastActivity: Date | null, now = new Date()): string {
  if ((status === "invited" || status === "opened") && lastActivity) {
    const days = (now.getTime() - lastActivity.getTime()) / 86400000;
    if (days >= 3) return "quiet";
  }
  return status;
}
export interface ChecklistItem { label: string; done: boolean; detail: string }
export function readinessChecklist(referees: RefereeLike[], required: number, hasShare: boolean): ChecklistItem[] {
  const primaries = referees.filter((r) => r.slot === "primary");
  const consented = primaries.filter((r) => ["consented", "completed"].includes(r.status)).length;
  const phones = primaries.filter((r) => r.response?.confirmedPhone || r.phone).length;
  const backup = referees.find((r) => r.slot === "backup");
  return [
    { label: `${required} consented primaries`, done: consented >= required, detail: `${consented} of ${required}` },
    { label: "Phone numbers confirmed", done: phones >= required, detail: `${phones} of ${required}` },
    { label: "References completed", done: readyCount(referees) >= required, detail: `${readyCount(referees)} of ${required}` },
    { label: "Backup ready", done: !!backup && ["consented", "completed"].includes(backup.status), detail: backup ? STATUS_LABEL[backup.status] ?? backup.status : "No backup yet" },
    { label: "Share link created", done: hasShare, detail: hasShare ? "Active" : "Not yet" },
  ];
}
/** Consent must be scoped: employer named, granted, not revoked, not expired. */
export function consentIsActive(c: { granted: boolean; revokedAt?: Date | null; expiresAt?: Date | null }, now = new Date()): boolean {
  if (!c.granted || c.revokedAt) return false;
  if (c.expiresAt && c.expiresAt.getTime() < now.getTime()) return false;
  return true;
}
/** Private feedback enters a packet ONLY on explicit referee opt-in. */
export function privateFeedbackVisible(r: { sharePrivateFeedback?: boolean | null }): boolean {
  return r.sharePrivateFeedback === true;
}
export function isPersonalEmail(email: string): boolean {
  const domain = email.split("@")[1]?.toLowerCase() ?? "";
  return ["gmail.com","yahoo.com","hotmail.com","outlook.com","icloud.com","proton.me","protonmail.com"].includes(domain);
}
export function daysUntil(date: Date | null, now = new Date()): number | null {
  if (!date) return null;
  return Math.ceil((date.getTime() - now.getTime()) / 86400000);
}
