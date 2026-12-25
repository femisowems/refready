// Branded HTML email shell for RefReady transactional mail.
// Table-based, inline CSS, solid Clearpath colors only — renders in
// Gmail/Outlook/Apple Mail without external CSS. Logo is the only image
// (with alt text); everything else is text and solid color.

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

const TEAL = "#0E7490";
const TEAL_DEEP = "#083F4F";
const MINT = "#2DD4BF";
const TINT = "#E6F4F7";
const INK = "#102A33";
const MUTED = "#4B6570";
const SITE = "https://refready.starterdev.com";

export type EmailContent = {
  preheader: string;
  heading: string;
  /** Paragraphs of plain text (escaped on render). */
  paragraphs: string[];
  cta?: { label: string; href: string };
  /** Small print under the CTA, e.g. expiry or consent note. */
  note?: string;
};

export function renderEmailHtml(content: EmailContent): string {
  const paragraphs = content.paragraphs
    .map((p) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:${INK};">${escapeHtml(p)}</p>`)
    .join("");
  const cta = content.cta
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 20px;"><tr>
        <td style="border-radius:999px;background-color:${TEAL};">
          <a href="${escapeHtml(content.cta.href)}" style="display:inline-block;padding:14px 32px;font-size:16px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:999px;">${escapeHtml(content.cta.label)}</a>
        </td></tr></table>
       <p style="margin:0 0 16px;font-size:13px;line-height:1.5;color:${MUTED};">Button not working? Copy this link into your browser:<br><a href="${escapeHtml(content.cta.href)}" style="color:${TEAL};word-break:break-all;">${escapeHtml(content.cta.href)}</a></p>`
    : "";
  const note = content.note
    ? `<p style="margin:0;font-size:14px;line-height:1.6;color:${MUTED};">${escapeHtml(content.note)}</p>`
    : "";

  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>RefReady</title></head>
<body style="margin:0;padding:0;background-color:${TINT};font-family:'Public Sans',-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(content.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:${TINT};">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;">
  <tr><td style="background-color:${TEAL_DEEP};border-radius:20px 20px 0 0;padding:28px 36px;">
    <a href="${SITE}" style="text-decoration:none;">
      <span style="display:inline-block;background-color:#ffffff;border-radius:12px;padding:8px 14px;">
        <img src="${SITE}/logo.png" alt="RefReady" width="150" style="display:block;border:0;max-width:150px;height:auto;">
      </span>
    </a>
    <p style="margin:14px 0 0;font-size:14px;line-height:1.5;color:#BFE6EF;">References, ready before they ask.</p>
  </td></tr>
  <tr><td style="background-color:#ffffff;border-radius:0 0 20px 20px;padding:36px 36px 32px;">
    <h1 style="margin:0 0 16px;font-size:26px;line-height:1.25;color:${TEAL_DEEP};">${escapeHtml(content.heading)}</h1>
    ${paragraphs}
    ${cta}
    ${note}
  </td></tr>
  <tr><td style="padding:24px 8px 0;">
    <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:${MUTED};">
      <a href="${SITE}/privacy" style="color:${TEAL};font-weight:600;">Privacy</a> &middot;
      <a href="${SITE}/terms" style="color:${TEAL};font-weight:600;">Terms</a> &middot;
      <a href="mailto:femi@starterdev.com" style="color:${TEAL};font-weight:600;">Contact</a>
    </p>
    <p style="margin:0;font-size:13px;line-height:1.6;color:${MUTED};">RefReady &mdash; References, ready before they ask.<br>
    Built by StarterDev &middot; Free while in beta &middot; Not a background check</p>
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:16px;"><tr>
      <td style="width:44px;height:4px;border-radius:2px;background-color:${MINT};font-size:0;">&nbsp;</td>
    </tr></table>
  </td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}
