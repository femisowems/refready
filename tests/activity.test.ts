import { describe, it, expect } from "vitest";
import { groupActivities, activityType } from "@/lib/activity";
describe("activity grouping", () => {
  it("groups consecutive duplicates only", () => {
    const items = Array.from({ length: 8 }, (_, i) =>
      ({ id: String(i), message: "Nudge sent to Priya", createdAt: new Date() }));
    items.push({ id: "9", message: "Invite sent", createdAt: new Date() });
    const grouped = groupActivities(items);
    expect(grouped).toHaveLength(2);
    expect(grouped[0].count).toBe(8);
  });
  it("types", () => {
    expect(activityType("Nudge sent to Priya")).toBe("nudges");
    expect(activityType("Employer packet viewed by Sam")).toBe("sharing");
  });
});
