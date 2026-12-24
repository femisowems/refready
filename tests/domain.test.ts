import { describe, it, expect } from "vitest";
import { readyCount, isPacketReady, deriveQuiet, readinessChecklist, consentIsActive, privateFeedbackVisible, isPersonalEmail } from "@/lib/domain";
import { hashToken } from "@/lib/tokens";
import { rateLimit } from "@/lib/rate-limit";

const ref = (slot: string, status: string, phone?: string) => ({ slot, status, phone, response: phone ? { confirmedPhone: phone } : null });
describe("readiness", () => {
  it("counts only completed primaries", () => {
    expect(readyCount([ref("primary", "completed"), ref("primary", "quiet"), ref("backup", "completed")])).toBe(1);
    expect(isPacketReady([ref("primary", "completed"), ref("primary", "completed")], 2)).toBe(true);
  });
  it("derives quiet after 3 days", () => {
    const old = new Date(Date.now() - 4 * 86400000);
    expect(deriveQuiet("opened", old)).toBe("quiet");
    expect(deriveQuiet("completed", old)).toBe("completed");
    expect(deriveQuiet("invited", new Date())).toBe("invited");
  });
  it("checklist reflects phones, backup, share", () => {
    const items = readinessChecklist([ref("primary", "completed", "123"), ref("primary", "consented"), ref("backup", "consented")], 2, false);
    expect(items.find((i) => i.label.includes("Phone"))?.done).toBe(false);
    expect(items.find((i) => i.label.includes("Backup"))?.done).toBe(true);
    expect(items.find((i) => i.label.includes("Share"))?.done).toBe(false);
  });
});
describe("consent", () => {
  it("revoked or expired consent is inactive", () => {
    expect(consentIsActive({ granted: true })).toBe(true);
    expect(consentIsActive({ granted: true, revokedAt: new Date() })).toBe(false);
    expect(consentIsActive({ granted: true, expiresAt: new Date(Date.now() - 1000) })).toBe(false);
    expect(consentIsActive({ granted: false })).toBe(false);
  });
  it("private feedback needs explicit opt-in", () => {
    expect(privateFeedbackVisible({})).toBe(false);
    expect(privateFeedbackVisible({ sharePrivateFeedback: false })).toBe(false);
    expect(privateFeedbackVisible({ sharePrivateFeedback: true })).toBe(true);
  });
});
describe("tokens & limits", () => {
  it("hashes deterministically and never equals raw", () => {
    expect(hashToken("abc")).toBe(hashToken("abc"));
    expect(hashToken("abc")).not.toContain("abc");
    expect(hashToken("abc")).not.toBe(hashToken("abd"));
  });
  it("rate limits after budget", () => {
    const key = `test:${Date.now()}`;
    expect(rateLimit(key, 2)).toBe(true); expect(rateLimit(key, 2)).toBe(true); expect(rateLimit(key, 2)).toBe(false);
  });
  it("labels personal email honestly", () => {
    expect(isPersonalEmail("a@gmail.com")).toBe(true);
    expect(isPersonalEmail("a@brightcart.com")).toBe(false);
  });
});
