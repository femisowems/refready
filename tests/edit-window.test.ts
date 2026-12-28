import { describe, it, expect } from "vitest";
import { editLockReason, viewerAllowed } from "@/lib/edit-window";
describe("edit window + viewer gate", () => {
  const now = new Date("2026-12-28T00:00:00Z");
  it("locks after viewed or 14d", () => {
    expect(editLockReason("2026-12-27", true, now)).toContain("viewed");
    expect(editLockReason("2026-12-01", false, now)).toContain("14 days");
    expect(editLockReason("2026-12-27", false, now)).toBeNull();
  });
  it("viewer must attest and match recipient", () => {
    expect(viewerAllowed("a@x.com", "a@x.com", true)).toBe(true);
    expect(viewerAllowed("a@x.com", "b@x.com", true)).toBe(false);
    expect(viewerAllowed(null, "b@x.com", true)).toBe(true);
    expect(viewerAllowed(null, "b@x.com", false)).toBe(false);
    expect(viewerAllowed(null, null, true)).toBe(false);
  });
});
