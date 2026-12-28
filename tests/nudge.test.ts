import { describe, it, expect } from "vitest";
import { nudgeCooldownUntil } from "@/lib/nudge";
describe("nudge cooldown", () => {
  const now = new Date("2026-12-28T14:08:00Z");
  it("blocks repeat within 24h (the 8-email bug)", () => {
    expect(nudgeCooldownUntil(new Date("2026-12-28T14:07:00Z"), now)).not.toBeNull();
    expect(nudgeCooldownUntil(new Date("2026-12-27T14:07:00Z"), now)).toBeNull();
    expect(nudgeCooldownUntil(null, now)).toBeNull();
  });
});
