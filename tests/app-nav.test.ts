import { describe, expect, it } from "vitest";
import { activeAppNav } from "@/lib/app-nav";
describe("activeAppNav (Home/Ask/Share)", () => {
  it("Home on dashboard/packets", () => { expect(activeAppNav("/dashboard")).toBe("home"); expect(activeAppNav("/packets/new")).toBe("home"); expect(activeAppNav("/packets/id")).toBe("home"); });
  it("Ask on ask flows", () => { expect(activeAppNav("/ask")).toBe("ask"); expect(activeAppNav("/self-request/new")).toBe("ask"); expect(activeAppNav("/people-ops/new")).toBe("ask"); expect(activeAppNav("/employer/new")).toBe("ask"); });
  it("Share on share", () => { expect(activeAppNav("/share")).toBe("share"); expect(activeAppNav("/packets")).toBe("home"); });
  it("nothing on settings/help", () => { expect(activeAppNav("/settings")).toBeNull(); expect(activeAppNav("/faq")).toBeNull(); expect(activeAppNav("/login")).toBeNull(); expect(activeAppNav("/contact")).toBeNull(); expect(activeAppNav("")).toBeNull(); expect(activeAppNav(undefined)).toBeNull(); expect(activeAppNav(null)).toBeNull(); });
});

import { readFileSync } from "node:fs";
describe("nav active state", () => {
  it("footer/header active state is pill-only, no underline", () => {
    for (const f of ["components/AppFooter.tsx", "components/AppHeader.tsx"]) {
      const src = readFileSync(f, "utf8");
      expect(src).not.toMatch(/decoration-mint|underline-offset-4/);
      expect(src).not.toMatch(/isActive \? "[^"]*underline/);
    }
  });
});
