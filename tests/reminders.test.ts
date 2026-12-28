import { describe, it, expect } from "vitest";
import { dueReminder, inQuietHours, buildIcs, isStale } from "@/lib/reminders";
describe("reminders", () => {
  const now = new Date("2026-12-28T15:00:00Z");
  it("day2/day5/deadline schedule with dedupe", () => {
    expect(dueReminder(new Date("2026-12-26T15:00:00Z"), null, [], now)).toBe("reminder_day2");
    expect(dueReminder(new Date("2026-12-20T15:00:00Z"), null, ["reminder_day2"], now)).toBe("reminder_day5");
    expect(dueReminder(new Date("2026-12-27T15:00:00Z"), new Date("2026-12-29T15:00:00Z"), [], now)).toBe("reminder_deadline");
    expect(dueReminder(new Date("2026-12-27T15:00:00Z"), null, [], now)).toBeNull();
    expect(dueReminder(null, null, [], now)).toBeNull();
  });
  it("quiet hours + ics + stale", () => {
    expect(inQuietHours("UTC", new Date("2026-12-28T03:00:00Z"))).toBe(true);
    expect(inQuietHours("UTC", new Date("2026-12-28T15:00:00Z"))).toBe(false);
    expect(buildIcs({ startsAt: now, durationMin: 15, title: "Call", description: "x" })).toContain("BEGIN:VEVENT");
    expect(isStale(new Date("2026-08-01"), now)).toBe(true);
    expect(isStale(new Date("2026-12-01"), now)).toBe(false);
  });
});
