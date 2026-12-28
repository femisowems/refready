// Candidate-content privacy: the person a reference is about must NOT read
// its content unless the author explicitly opts public. Pure, unit-tested.
export const PUBLIC_SCOPE = "public_to_candidate";
export interface ConsentLike { scope: string; granted: boolean; grantedAt: Date | string;
  revokedAt?: Date | string | null; expiresAt?: Date | string | null }

export function isPublicToCandidate(consents: ConsentLike[] | undefined | null, now = new Date()): boolean {
  if (!consents?.length) return false;
  const rows = consents.filter((c) => c.scope === PUBLIC_SCOPE)
    .sort((a, b) => +new Date(a.grantedAt) - +new Date(b.grantedAt));
  const latest = rows[rows.length - 1];
  if (!latest?.granted || latest.revokedAt) return false;
  if (latest.expiresAt && new Date(latest.expiresAt) <= now) return false;
  return true;
}
/** Private feedback is candidate-readable ONLY in the self-request flow,
 *  where the candidate explicitly asked for it and the author is told so. */
export function canCandidateReadPrivateFeedback(packetKind: string): boolean {
  return packetKind === "self_request";
}
export interface ResponseLike {
  answers?: string | null; wouldWorkAgain?: string | null;
  writtenStatement?: string | null; shareStatement?: boolean | null;
  privateFeedback?: string | null; sharePrivateFeedback?: boolean | null;
  signatureName?: string | null; [k: string]: unknown;
}
/** Strip reference content for candidate-facing surfaces unless public. */
export function redactResponseForCandidate<T extends ResponseLike>(
  response: T | null | undefined, consents: ConsentLike[] | undefined | null, packetKind: string,
): T | null {
  if (!response) return null;
  const pub = isPublicToCandidate(consents);
  const out: T = { ...response };
  if (!pub) {
    out.answers = null; out.wouldWorkAgain = null;
    out.writtenStatement = null; out.shareStatement = false;
    out.signatureName = null;
  }
  if (!canCandidateReadPrivateFeedback(packetKind)) {
    out.privateFeedback = null; out.sharePrivateFeedback = false;
  }
  return out;
}
/** Employer packet may show the full response only with active
 *  be_reference + share_contact consent (latest record per scope). */
export function canEmployerReadResponse(consents: ConsentLike[] | undefined | null, now = new Date()): boolean {
  if (!consents?.length) return false;
  const latestActive = (scope: string) => {
    const rows = consents.filter((c) => c.scope === scope)
      .sort((a, b) => +new Date(a.grantedAt) - +new Date(b.grantedAt));
    const l = rows[rows.length - 1];
    return !!l?.granted && !l.revokedAt && !(l.expiresAt && new Date(l.expiresAt) <= now);
  };
  return latestActive("be_reference") && latestActive("share_contact");
}
