// Pure helpers for the reference completion page. Unit-tested.
export interface ConsentRow {
  scope: string; granted: boolean;
  grantedAt: string; revokedAt: string | null; expiresAt: string | null;
  employerName?: string; roleTitle?: string | null;
}
export const REFEREE_CONSENT_LABEL: Record<string, string> = {
  be_reference: "Be a reference for this role",
  share_contact: "Share my contact details in the packet",
  employer_contact: "Employer may contact me for a short call",
  keep_on_bench: "Keep my details for future roles (ask me again first)",
  share_private_feedback: "Share my private feedback in the packet",
  public_to_candidate: "Public feedback/reference — the person this is about may read this",
};
/** Latest record per scope wins (resubmits create new rows). */
export function latestConsents(rows: ConsentRow[] | undefined | null): ConsentRow[] {
  if (!rows?.length) return [];
  const byScope = new Map<string, ConsentRow>();
  for (const r of [...rows].sort((a, b) => +new Date(a.grantedAt) - +new Date(b.grantedAt)))
    byScope.set(r.scope, r);
  const order = Object.keys(REFEREE_CONSENT_LABEL);
  return [...byScope.values()].sort((a, b) => order.indexOf(a.scope) - order.indexOf(b.scope));
}
export function consentState(c: ConsentRow, now = new Date()): "Active" | "Revoked" | "Expired" | "Not given" {
  if (!c.granted) return "Not given";
  if (c.revokedAt) return "Revoked";
  if (c.expiresAt && new Date(c.expiresAt) <= now) return "Expired";
  return "Active";
}
export function countAnswers(raw: string | null | undefined): number {
  if (!raw) return 0;
  try {
    const obj = JSON.parse(raw) as Record<string, unknown>;
    return Object.values(obj).filter((v) => v !== null && v !== "" && !(Array.isArray(v) && v.length === 0)).length;
  } catch { return 0; }
}
export interface BookingRow { kind: string; startsAt: string; timezone: string; durationMin?: number; status: string }
export function upcomingBookings(rows: BookingRow[] | undefined | null, now = new Date()): BookingRow[] {
  if (!rows?.length) return [];
  return rows.filter((b) => b.status === "booked" && new Date(b.startsAt) >= new Date(now.getTime() - 3600000))
    .sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt));
}
export function fmtWhen(iso: string | null | undefined, timeZone?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(+d)) return "—";
  try {
    return d.toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric",
      hour: "numeric", minute: "2-digit", ...(timeZone ? { timeZone, timeZoneName: "short" } : {}) });
  } catch {
    return d.toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
  }
}
export function fmtDay(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(+d) ? "—" : d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}
