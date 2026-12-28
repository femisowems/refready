import { describe, it, expect } from "vitest";
import { latestConsents, consentState, countAnswers, upcomingBookings } from "@/lib/completion";

const c = (scope: string, granted: boolean, grantedAt: string, extra = {}) =>
  ({ scope, granted, grantedAt, revokedAt: null, expiresAt: null, ...extra });
describe("completion helpers", () => {
  it("latest consent per scope wins, ordered", () => {
    const rows = latestConsents([
      c("share_contact", false, "2026-12-01T00:00:00Z"),
      c("be_reference", true, "2026-12-01T00:00:00Z"),
      c("share_contact", true, "2026-12-02T00:00:00Z"),
    ]);
    expect(rows.map((r) => r.scope)).toEqual(["be_reference", "share_contact"]);
    expect(rows[1].granted).toBe(true);
    expect(latestConsents(null)).toEqual([]);
  });
  it("consent states", () => {
    const now = new Date("2026-12-28T00:00:00Z");
    expect(consentState(c("be_reference", true, "2026-12-01T00:00:00Z"), now)).toBe("Active");
    expect(consentState(c("be_reference", false, "2026-12-01T00:00:00Z"), now)).toBe("Not given");
    expect(consentState(c("be_reference", true, "2026-12-01T00:00:00Z", { revokedAt: "2026-12-02T00:00:00Z" }), now)).toBe("Revoked");
    expect(consentState(c("be_reference", true, "2026-12-01T00:00:00Z", { expiresAt: "2026-12-20T00:00:00Z" }), now)).toBe("Expired");
  });
  it("counts answers, ignores empties/bad json", () => {
    expect(countAnswers(JSON.stringify({ a: "Yes", b: "", c: [], d: ["Delivery"] }))).toBe(2);
    expect(countAnswers("nope")).toBe(0);
    expect(countAnswers(null)).toBe(0);
  });
  it("upcoming bookings only, sorted", () => {
    const now = new Date("2026-12-28T12:00:00Z");
    const rows = upcomingBookings([
      { kind: "employer_call", startsAt: "2026-12-30T15:00:00Z", timezone: "America/Toronto", status: "booked" },
      { kind: "fill_together", startsAt: "2026-12-29T15:00:00Z", timezone: "America/Toronto", status: "booked" },
      { kind: "employer_call", startsAt: "2026-12-20T15:00:00Z", timezone: "America/Toronto", status: "booked" },
      { kind: "employer_call", startsAt: "2026-12-31T15:00:00Z", timezone: "America/Toronto", status: "cancelled" },
    ], now);
    expect(rows.map((r) => r.kind)).toEqual(["fill_together", "employer_call"]);
  });
});
