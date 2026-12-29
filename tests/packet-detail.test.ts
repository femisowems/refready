import { describe, it, expect } from "vitest";
import { readinessPercent, deadlineLabel, nextBestAction, parseAnswers, parseStrengths, shareStatus, referenceTimeline } from "@/lib/packet-detail";

const now = new Date("2026-12-28T12:00:00Z");
describe("packet detail helpers", () => {
  it("readiness percent caps", () => {
    expect(readinessPercent(1, 2)).toBe(50);
    expect(readinessPercent(3, 2)).toBe(100);
    expect(readinessPercent(0, 0)).toBe(100);
  });
  it("deadline labels", () => {
    expect(deadlineLabel(null, now)).toContain("No deadline");
    expect(deadlineLabel(new Date("2026-12-30T12:00:00Z"), now)).toContain("2 days left");
    expect(deadlineLabel(new Date("2026-12-27T12:00:00Z"), now)).toContain("Overdue");
  });
  it("next action prioritizes bounce, quiet, share", () => {
    expect(nextBestAction([{ name: "A", slot: "primary", status: "bounced" }], 1, null, false, now).title).toContain("Fix A");
    const old = new Date(now.getTime() - 5 * 86400000);
    expect(nextBestAction([{ name: "B", slot: "primary", status: "opened", openedAt: old }], 1, null, false, now).title).toContain("Nudge B");
    expect(nextBestAction([{ name: "C", slot: "primary", status: "completed" }], 1, null, false, now).title).toContain("share");
    expect(nextBestAction([{ name: "C", slot: "primary", status: "completed" }], 1, null, true, now).title).toContain("Shared");
  });
  it("parses answers readable + strengths", () => {
    const rows = parseAnswers("quick", JSON.stringify({ reliable: "Yes", strengths: ["Delivery", "Ownership"], extra: "x" }));
    expect(rows[0].question).toContain("reliable");
    expect(rows.find((r) => r.answer.includes("Delivery"))).toBeTruthy();
    expect(parseAnswers("quick", "not json")).toEqual([]);
    expect(parseStrengths('["Delivery"]')).toEqual(["Delivery"]);
    expect(parseStrengths("Delivery, Ownership")).toEqual(["Delivery", "Ownership"]);
  });
  it("share status + timeline sorted", () => {
    expect(shareStatus({ revokedAt: null, expiresAt: new Date(now.getTime() + 86400000) }, now)).toBe("Active");
    expect(shareStatus({ revokedAt: now, expiresAt: new Date(now.getTime() + 86400000) }, now)).toBe("Revoked");
    const tl = referenceTimeline({
      createdAt: now, inviteSentAt: new Date(now.getTime() + 1000), openedAt: null,
      lastNudgeAt: null, nudgeCount: 0, status: "invited", declineReason: null,
      consents: [], response: null, bookings: [],
      emailEvents: [{ template: "invite", status: "bounced", detail: "nope", createdAt: new Date(now.getTime() + 2000) }],
    });
    expect(tl.map((e) => e.label)).toEqual(["Added to packet", "Invite sent", "Email bounced (invite)"]);
  });
});

import { shareMetaLine } from "@/lib/packet-detail";
describe("shareMetaLine", () => {
  const now = new Date("2026-12-29T12:00:00Z");
  it("active: each date once, expires-in, views, last viewed", () => {
    const line = shareMetaLine({ createdAt: new Date("2026-12-28T12:00:00Z"),
      expiresAt: new Date("2027-01-11T12:00:00Z"), revokedAt: null, viewCount: 2,
      lastViewedAt: new Date("2026-12-29T09:00:00Z") }, now);
    expect(line).toContain("Created Dec 28, 2026");
    expect(line).toContain("Expires in 13d (Jan 11, 2027)");
    expect(line).toContain("2 views");
    expect(line).toContain("last viewed 3h ago");
    expect(line.match(/Dec 28/g)).toHaveLength(1);
  });
  it("revoked/expired show that date instead of expiry countdown", () => {
    expect(shareMetaLine({ createdAt: now, expiresAt: now, revokedAt: now, viewCount: 0, lastViewedAt: null }, now))
      .toContain("Revoked");
    expect(shareMetaLine({ createdAt: now, expiresAt: new Date(now.getTime() - 1), revokedAt: null, viewCount: 1, lastViewedAt: null }, now))
      .toContain("1 view");
  });
});
