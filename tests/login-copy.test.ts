import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

describe("login page + honest reference-account copy", () => {
  it("no outdated 'no account(s) for references' claims anywhere user-facing", () => {
    const files = [...walk("app"), ...walk("components"), ...walk("lib"), "README.md"]
      .filter((f) => /\.(tsx?|md)$/.test(f));
    for (const f of files) {
      const src = readFileSync(f, "utf8").toLowerCase();
      expect(src, f).not.toContain("no accounts for your references");
      expect(src, f).not.toContain("no account for your references");
    }
  });
  it("login page has trust line, auto-account note, centered card", () => {
    const page = readFileSync("app/login/page.tsx", "utf8");
    expect(page).toContain("Consent-first · expiring links · not a background check");
    expect(page).toContain("account is created automatically");
    expect(page).toContain("items-center justify-center");
  });
  it("login form has check-email, resend, wrong-email and expired states", () => {
    const form = readFileSync("components/LoginForm.tsx", "utf8");
    for (const s of ["Check your email", "Resend link", "Use a different email", "expired or was already used", "text-base"])
      expect(form).toContain(s);
  });
});
