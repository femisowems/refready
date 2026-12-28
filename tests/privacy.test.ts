import { describe, it, expect } from "vitest";
import { isPublicToCandidate, canCandidateReadPrivateFeedback, redactResponseForCandidate, PUBLIC_SCOPE } from "@/lib/privacy";

const c = (granted: boolean, grantedAt: string, extra = {}) =>
  ({ scope: PUBLIC_SCOPE, granted, grantedAt, revokedAt: null, expiresAt: null, ...extra });
const resp = { answers: '{"reliable":"Yes"}', wouldWorkAgain: "Yes", writtenStatement: "Great.",
  shareStatement: true, privateFeedback: "Grow.", sharePrivateFeedback: false,
  signatureName: "Sample", confirmedEmail: "s@example.com", submittedAt: "2026-12-28" };
describe("candidate content privacy", () => {
  it("default off: no consent = not public", () => {
    expect(isPublicToCandidate([])).toBe(false);
    expect(isPublicToCandidate(undefined)).toBe(false);
    expect(isPublicToCandidate([c(false, "2026-12-28")])).toBe(false);
  });
  it("latest opt-in wins; revoked/expired not public", () => {
    expect(isPublicToCandidate([c(false, "2026-12-01"), c(true, "2026-12-02")])).toBe(true);
    expect(isPublicToCandidate([c(true, "2026-12-01"), c(false, "2026-12-02")])).toBe(false);
    expect(isPublicToCandidate([c(true, "2026-12-01", { revokedAt: "2026-12-03" })])).toBe(false);
    expect(isPublicToCandidate([c(true, "2026-12-01", { expiresAt: "2026-12-10" })],
      new Date("2026-12-28"))).toBe(false);
  });
  it("redacts answers/statement/wouldWorkAgain/signature unless public", () => {
    const red = redactResponseForCandidate(resp, [], "candidate")!;
    expect(red.answers).toBeNull(); expect(red.wouldWorkAgain).toBeNull();
    expect(red.writtenStatement).toBeNull(); expect(red.signatureName).toBeNull();
    expect(red.privateFeedback).toBeNull();
    // status/contact metadata survives
    expect(red.confirmedEmail).toBe("s@example.com"); expect(red.submittedAt).toBe("2026-12-28");
    const pub = redactResponseForCandidate(resp, [c(true, "2026-12-28")], "candidate")!;
    expect(pub.answers).toContain("reliable"); expect(pub.writtenStatement).toBe("Great.");
    expect(pub.privateFeedback).toBeNull(); // public opt-in does not expose private feedback
  });
  it("private feedback only in self-request flow", () => {
    expect(canCandidateReadPrivateFeedback("self_request")).toBe(true);
    expect(canCandidateReadPrivateFeedback("candidate")).toBe(false);
    expect(redactResponseForCandidate(resp, [], "self_request")!.privateFeedback).toBe("Grow.");
    expect(redactResponseForCandidate(resp, [], "employer_request")!.privateFeedback).toBeNull();
  });
});
import { canEmployerReadResponse } from "@/lib/privacy";
describe("employer full response gate", () => {
  const g = (scope: string, granted = true, extra = {}) =>
    ({ scope, granted, grantedAt: "2026-12-28", revokedAt: null, expiresAt: null, ...extra });
  it("requires active be_reference + share_contact", () => {
    expect(canEmployerReadResponse([g("be_reference"), g("share_contact")])).toBe(true);
    expect(canEmployerReadResponse([g("be_reference")])).toBe(false);
    expect(canEmployerReadResponse([])).toBe(false);
    expect(canEmployerReadResponse([g("be_reference"), g("share_contact", true, { revokedAt: "2026-12-29" })])).toBe(false);
  });
});
