import { describe, it, expect } from "vitest";
import { AVAILABILITY_OPTIONS, DECLINE_REASONS, availabilitySelectValue } from "@/lib/form-options";
describe("form options", () => {
  it("availability presets + custom fallback", () => {
    expect(AVAILABILITY_OPTIONS).toContain("Any time");
    expect(availabilitySelectValue("Morning")).toBe("Morning");
    expect(availabilitySelectValue("Tue-Thu after 4pm")).toBe("Custom");
    expect(availabilitySelectValue("")).toBe("");
    expect(availabilitySelectValue(null)).toBe("");
  });
  it("decline reason chips", () => {
    expect(DECLINE_REASONS).toContain("Company policy");
    expect(DECLINE_REASONS.length).toBe(5);
  });
});
