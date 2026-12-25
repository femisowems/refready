import { describe, expect, it } from "vitest";
import { activeAppNav } from "@/lib/app-nav";

describe("activeAppNav", () => {
  it("marks Dashboard only on the dashboard route", () => {
    expect(activeAppNav("/dashboard")).toBe("dashboard");
    expect(activeAppNav("/dashboard/anything")).toBeNull();
  });

  it("marks Packets on packet routes", () => {
    expect(activeAppNav("/packets")).toBe("packets");
    expect(activeAppNav("/packets/new")).toBe("packets");
    expect(activeAppNav("/packets/packet-id")).toBe("packets");
    expect(activeAppNav("/packets-old")).toBeNull();
  });

  it("marks Help only on help routes", () => {
    expect(activeAppNav("/help")).toBe("help");
    expect(activeAppNav("/faq")).toBe("help");
    expect(activeAppNav("/contact")).toBe("help");
    expect(activeAppNav("/contact/support")).toBe("help");
  });

  it("marks nothing on Settings or unrelated routes", () => {
    expect(activeAppNav("/settings")).toBeNull();
    expect(activeAppNav("/self-request/new")).toBeNull();
    expect(activeAppNav(null)).toBeNull();
    expect(activeAppNav(undefined)).toBeNull();
  });
});
