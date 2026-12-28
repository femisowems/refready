import { describe, it, expect } from "vitest";
import { archivedIdsFromEvents, legacyArchivedShareIds, userNote } from "@/lib/share-archive";
describe("share archive metadata", () => {
  it("latest event wins", () => {
    const ev = [
      { template: "share_archived", detail: "s1", createdAt: "2026-12-28T10:00:00Z" },
      { template: "share_restored", detail: "s1", createdAt: "2026-12-28T11:00:00Z" },
      { template: "share_archived", detail: "s2", createdAt: "2026-12-28T10:00:00Z" },
    ];
    expect(archivedIdsFromEvents(ev)).toEqual(["s2"]);
  });
  it("never renders internal JSON as user note", () => {
    expect(userNote('{"archivedShareIds":["x"]}')).toBeNull();
    expect(userNote('{"note":"hello","customQuestions":["q"]}')).toBe("hello");
    expect(userNote("plain note")).toBe("plain note");
    expect(legacyArchivedShareIds('{"archivedShareIds":["x"]}')).toEqual(["x"]);
  });
});
