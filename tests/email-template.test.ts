import { describe, expect, it } from "vitest";
import { escapeHtml, renderEmailHtml } from "@/lib/email-template";

describe("renderEmailHtml", () => {
  const html = renderEmailHtml({
    preheader: "Your sign-in link",
    heading: "Sign in to RefReady",
    paragraphs: ["Tap below."],
    cta: { label: "Sign in", href: "https://refready.starterdev.com/api/auth/verify?token=abc" },
    note: "Expires in 30 minutes, single use.",
  });

  it("contains the CTA href and label", () => {
    expect(html).toContain('href="https://refready.starterdev.com/api/auth/verify?token=abc"');
    expect(html).toContain("Sign in");
  });

  it("includes preheader, footer links and brand lines", () => {
    expect(html).toContain("Your sign-in link");
    expect(html).toContain("https://refready.starterdev.com/privacy");
    expect(html).toContain("https://refready.starterdev.com/terms");
    expect(html).toContain("Built by StarterDev");
    expect(html).toContain("Not a background check");
    expect(html).toContain('alt="RefReady"');
  });

  it("escapes untrusted input in heading, paragraphs and href", () => {
    const evil = renderEmailHtml({
      preheader: "<script>alert(1)</script>",
      heading: '<img src=x onerror="alert(1)">',
      paragraphs: ["<b>hi</b> & bye"],
      cta: { label: '"><svg>', href: 'https://example.com/?q="><script>' },
    });
    expect(evil).not.toContain("<script>alert(1)</script>");
    expect(evil).not.toContain('onerror="alert(1)"');
    expect(evil).toContain("&lt;b&gt;hi&lt;/b&gt; &amp; bye");
    expect(evil).not.toContain('"><svg>');
  });

  it("escapeHtml covers quotes", () => {
    expect(escapeHtml(`a"b'c`)).toBe("a&quot;b&#39;c");
  });
});
