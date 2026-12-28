// 14-day no-response archive; deadline max 90 days; invite min(deadline,14d).
export const ARCHIVE_AFTER_DAYS = 14;
export const MAX_DEADLINE_DAYS = 90;
export function deadlineValid(deadline: Date | null, now = new Date()): boolean {
  if (!deadline) return true;
  const days = (deadline.getTime() - now.getTime()) / 86400000;
  return days >= -1 && days <= MAX_DEADLINE_DAYS;
}
export function inviteDays(deadline: Date | null | undefined, now = new Date()): number {
  if (!deadline) return ARCHIVE_AFTER_DAYS;
  const days = (deadline.getTime() - now.getTime()) / 86400000;
  return Math.max(1, Math.min(ARCHIVE_AFTER_DAYS, days));
}
export function shouldAutoArchive(r: { status: string; inviteSentAt: Date | string | null;
  response?: { submittedAt?: Date | string | null } | null }, now = new Date()): boolean {
  if (!["invited", "opened", "quiet"].includes(r.status)) return false;
  if (r.response?.submittedAt || !r.inviteSentAt) return false;
  return now.getTime() - new Date(r.inviteSentAt).getTime() > ARCHIVE_AFTER_DAYS * 86400000;
}
