// Author-account gate for edit/withdraw/delete. Receipt view stays token-only.
export function authorEmails(referee: { email: string;
  response?: { confirmedEmail?: string | null } | null }): string[] {
  return [referee.response?.confirmedEmail, referee.email]
    .filter(Boolean).map((e) => String(e).toLowerCase());
}
export function canAuthorAct(userEmail: string | null | undefined,
  referee: { email: string; response?: { confirmedEmail?: string | null } | null }): boolean {
  if (!userEmail) return false;
  return authorEmails(referee).includes(userEmail.toLowerCase());
}
export function safeNext(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return "/dashboard";
  return next;
}
