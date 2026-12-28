import { describe, it, expect } from "vitest";
import { verificationLevel, parseCustomQuestions, csvCell } from "@/lib/identity";
describe("identity + custom questions", () => {
  it("labels honestly", () => {
    expect(verificationLevel("priya@acme.com", "Acme")).toContain("domain match");
    expect(verificationLevel("priya@other.com", "Acme")).toBe("Work email confirmed");
    expect(verificationLevel("priya@gmail.com", "Acme")).toContain("not verified");
    expect(verificationLevel(null, "Acme")).toContain("not confirmed");
  });
  it("custom questions capped at 3", () => {
    expect(parseCustomQuestions(JSON.stringify({ customQuestions: ["a", "b", "c", "d"] }))).toEqual(["a", "b", "c"]);
    expect(parseCustomQuestions("plain note")).toEqual([]);
  });
  it("csv escaping", () => { expect(csvCell('a,"b"')).toBe('"a,""b"""'); });
});
