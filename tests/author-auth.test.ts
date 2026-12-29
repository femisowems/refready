import { describe, it, expect } from "vitest";
import { canAuthorAct, safeNext, homePath } from "@/lib/author-auth";
describe("author auth gate", () => {
  const referee = { email: "priya@acme.com", response: { confirmedEmail: "priya@work.com" } };
  it("matches confirmed or invite email only", () => {
    expect(canAuthorAct("priya@work.com", referee)).toBe(true);
    expect(canAuthorAct("PRIYA@ACME.COM", referee)).toBe(true);
    expect(canAuthorAct("candidate@example.com", referee)).toBe(false);
    expect(canAuthorAct(null, referee)).toBe(false);
  });
  it("safe next path", () => {
    expect(safeNext("/r/edit/abc")).toBe("/r/edit/abc");
    expect(safeNext("//evil.com")).toBe("/dashboard");
    expect(safeNext("https://evil.com")).toBe("/dashboard");
    expect(safeNext(null)).toBe("/dashboard");
    expect(safeNext("/")).toBe("/dashboard");
    expect(safeNext("/?signed_out=1")).toBe("/dashboard");
    expect(safeNext("/login?next=/ask")).toBe("/dashboard");
    expect(safeNext("/employer")).toBe("/employer");
  });
  it("signed-in home is dashboard", () => {
    expect(homePath(true)).toBe("/dashboard");
    expect(homePath(false)).toBe("/");
  });
});
