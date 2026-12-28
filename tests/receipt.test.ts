import { describe, it, expect } from "vitest";
import { receiptSummaryLines, editConsentError, isEditTokenPurpose, EDIT_TOKEN_DAYS } from "@/lib/receipt";
import { templates } from "@/lib/email";

describe("receipt helpers", () => {
  it("summary lines cover style, answers, statement, private feedback", () => {
    const lines = receiptSummaryLines({
      candidate: "A", employer: "Shell", role: "Dev", submittedAt: "2026-12-28T18:00:00Z",
      style: "quick", answers: JSON.stringify({ reliable: "Yes", wouldWorkAgain: "Yes" }),
      wouldWorkAgain: "Yes", writtenStatement: "Great.", shareStatement: false,
      privateFeedback: "Grow.", sharePrivateFeedback: false,
      preferredContact: "phone", timezone: "America/Toronto", availability: "Mornings",
    });
    const all = lines.join("\n");
    expect(all).toContain("Quick taps · 2 answers");
    expect(all).toContain("kept out of the packet");
    expect(all).toContain("only the candidate sees it");
    expect(all).toContain("Phone first · America/Toronto · Mornings");
  });
  it("updated line when edited later", () => {
    const lines = receiptSummaryLines({ candidate: "A", employer: "E", role: "R",
      submittedAt: "2026-12-28T18:00:00Z", updatedAt: "2026-12-29T18:00:00Z" });
    expect(lines[0]).toContain("Updated:");
    expect(lines[0]).toContain("first submitted");
  });
  it("edit consent requires both scopes", () => {
    expect(editConsentError({ be_reference: true, share_contact: true })).toBeNull();
    expect(editConsentError({ be_reference: true })).toContain("required");
    expect(editConsentError(undefined)).toContain("required");
  });
  it("edit token purpose + expiry", () => {
    expect(isEditTokenPurpose("referee_edit")).toBe(true);
    expect(isEditTokenPurpose("referee_invite")).toBe(false);
    expect(EDIT_TOKEN_DAYS).toBe(30);
  });
  it("receipt email template has summary + edit link, html escaped", () => {
    const t = templates.referenceReceipt({ candidate: "Femi <b>", employer: "Shell", role: "Dev",
      link: "https://refready.starterdev.com/r/edit/abc", summary: ["Submitted: today", "Form: Quick taps"] });
    expect(t.subject.toLowerCase()).toContain("receipt");
    expect(t.text).toContain("https://refready.starterdev.com/r/edit/abc");
    expect(t.text).toContain("30 days");
    expect(t.html).toContain("View what you said");
    expect(t.html).not.toContain("Femi <b>");
  });
});
