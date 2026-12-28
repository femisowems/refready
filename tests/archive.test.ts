import { describe, it, expect } from "vitest";
import { deadlineValid, inviteDays, shouldAutoArchive } from "@/lib/archive";
describe("14-day archive", () => {
  const now = new Date("2026-12-28T00:00:00Z");
  it("deadline max 90d, invite min(deadline,14)", () => {
    expect(deadlineValid(new Date("2027-06-01"), now)).toBe(false);
    expect(deadlineValid(new Date("2027-02-01"), now)).toBe(true);
    expect(inviteDays(new Date("2027-02-01"), now)).toBe(14);
    expect(inviteDays(new Date("2027-01-04"), now)).toBe(7);
    expect(inviteDays(null, now)).toBe(14);
  });
  it("auto-archive only no-response after 14d", () => {
    expect(shouldAutoArchive({ status: "opened", inviteSentAt: "2026-12-01" }, now)).toBe(true);
    expect(shouldAutoArchive({ status: "completed", inviteSentAt: "2026-12-01" }, now)).toBe(false);
    expect(shouldAutoArchive({ status: "declined", inviteSentAt: "2026-12-01" }, now)).toBe(false);
    expect(shouldAutoArchive({ status: "invited", inviteSentAt: "2026-12-20" }, now)).toBe(false);
  });
});
