import { describe, it, expect } from "vitest";
import { archivedShareIds, withArchivedShare } from "@/lib/share-archive";
describe("share archive", () => {
  it("round-trips ids", () => {
    const note = withArchivedShare(null, "s1", true);
    expect(archivedShareIds(note)).toEqual(["s1"]);
    expect(archivedShareIds(withArchivedShare(note, "s1", false))).toEqual([]);
    expect(archivedShareIds("plain")).toEqual([]);
  });
});
