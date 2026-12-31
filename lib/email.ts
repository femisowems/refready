import { db } from "./db";
import { renderEmailHtml } from "./email-template";

// Postmark adapter with console fallback. No token configured => email is
// logged (dev) and recorded as an EmailEvent with provider "console".
export async function sendEmail(opts: { to: string; subject: string; text: string; html?: string; template: string; refereeId?: string }) {
  const token = process.env.POSTMARK_SERVER_TOKEN;
  let provider = "console"; let status = "sent"; let detail: string | undefined;
  if (token) {
    provider = "postmark";
    try {
      const res = await fetch("https://api.postmarkapp.com/email", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json", "X-Postmark-Server-Token": token },
        body: JSON.stringify({ From: process.env.POSTMARK_FROM_EMAIL ?? "RefReady <hello@example.com>", To: opts.to, Subject: opts.subject, TextBody: opts.text, ...(opts.html ? { HtmlBody: opts.html } : {}), MessageStream: "outbound" }),
      });
      if (!res.ok) { status = "failed"; detail = `Postmark ${res.status}`; }
    } catch (e) { status = "failed"; detail = String(e); }
  } else {
    console.log(`\n[email:${opts.template}] To: ${opts.to}\nSubject: ${opts.subject}\n${opts.text}\n`);
  }
  await db.emailEvent.create({ data: { toEmail: opts.to, template: opts.template, provider, status, detail, refereeId: opts.refereeId } }).catch(() => {});
  return { provider, status };
}

const rawTemplates = {
  magicLink: (link: string) => ({ subject: "Your RefReady sign-in link", text: `Sign in to RefReady:\n${link}\n\nThis link expires in 30 minutes and can be used once. If you did not request it, ignore this email.` }),
  refereeInvite: (p: { candidate: string; employer: string; role: string; link: string; note?: string }) => ({
    subject: `${p.candidate} asked you to be a reference`,
    text: `Hi,\n\n${p.candidate} is a finalist for ${p.role} at ${p.employer} and asked you to be a professional reference.\n${p.note ? `\n"${p.note}"\n` : ""}\nRefReady lets you choose how: fill a short form yourself (about 5 minutes), fill it together on a call, or book a short call with the employer. Respond from this link — no password. Sign-in is only needed afterwards if you want to edit, withdraw, or delete your submission.\n\n${p.link}\n\nNothing is shared without your consent. You can decline from the same link.` }),
  reminder: (p: { candidate: string; employer: string; link: string }) => ({
    subject: `Gentle reminder: reference for ${p.candidate}`,
    text: `Hi,\n\nA quick, polite nudge about the reference for ${p.candidate} (${p.employer}). It takes about 5 minutes, and you choose what is shared.\n\n${p.link}\n\nCan't do it? Declining from the link helps ${p.candidate} activate a backup in time.` }),
  bouncedAlert: (p: { referee: string; email: string }) => ({
    subject: `Reference invite bounced: ${p.referee}`,
    text: `The invite to ${p.referee} <${p.email}> bounced. Check the address in your dashboard or activate your backup so your packet stays on track.` }),
  packetReady: (p: { employer: string; link: string }) => ({
    subject: `Your ${p.employer} reference packet is ready`,
    text: `Your packet is ready to share. Create or copy an expiring share link from your dashboard:\n${p.link}` }),
  employerRequest: (p: { employer: string; role: string; link: string; required: number }) => ({
    subject: `${p.employer} asked for ${p.required} references`,
    text: `${p.employer} asked you to send ${p.required} professional references for ${p.role}.\n\nShare a ready bench in one tap, or add references and RefReady sends the invites:\n${p.link}\n\nYou see the same live status the employer sees. Nothing is shared without each reference's consent.` }),
  bookingConfirmed: (p: { kind: string; when: string; timezone: string }) => ({
    subject: "Reference call booked",
    text: `Your ${p.kind === "fill_together" ? "fill-it-together call" : "employer reference call"} is booked for ${p.when} (${p.timezone}), about 15 minutes. You can reschedule or cancel from your reference link.` }),
  referenceReceipt: (p: { candidate: string; employer: string; role: string; link: string; summary: string[]; updated?: boolean }) => ({
    subject: p.updated ? `Updated receipt: your reference for ${p.candidate}` : `Receipt: your reference for ${p.candidate} is complete`,
    text: `Hi,\n\nThank you — your reference for ${p.candidate} (${p.role} at ${p.employer}) is ${p.updated ? "updated" : "complete"}. ${p.candidate} has been notified. ${p.employer} only sees what you consented to share, through an expiring link.\n\nYour receipt:\n${p.summary.map((s) => `- ${s}`).join("\n")}\n\nView exactly what you said with your secure link (expires in 30 days; keep it private — anyone with it can view your receipt). To edit, withdraw consent, delete, or turn the link off, sign in with this email address first:\n${p.link}\n\nChanged your mind? The same page lets you withdraw consent or turn the edit link off.` }),
  referenceUpdated: (p: { referee: string; employer: string; link: string }) => ({
    subject: `${p.referee} updated their reference`,
    text: `${p.referee} made changes to their reference in your ${p.employer} packet. Review the updated packet:\n${p.link}` }),
};

// Every template renders a branded HTML body alongside its plain-text
// fallback; send sites pass both to Postmark (multipart).
function withHtml<A extends unknown[], T extends { subject: string; text: string }>(
  make: (...args: A) => T,
  content: (...args: A) => Parameters<typeof renderEmailHtml>[0],
) {
  return (...args: A) => ({ ...make(...args), html: renderEmailHtml(content(...args)) });
}

export const templates = {
  magicLink: withHtml(rawTemplates.magicLink, (link: string) => ({
    preheader: "Your RefReady sign-in link — expires in 30 minutes.",
    heading: "Sign in to RefReady",
    paragraphs: ["Tap the button below to sign in. No password to remember."],
    cta: { label: "Sign in to RefReady", href: link },
    note: "This link expires in 30 minutes and can be used once. If you did not request it, ignore this email.",
  })),
  refereeInvite: withHtml(rawTemplates.refereeInvite, (p) => ({
    preheader: `${p.candidate} asked you to be a professional reference.`,
    heading: `${p.candidate} asked you to be a reference`,
    paragraphs: [
      `${p.candidate} is a finalist for ${p.role} at ${p.employer} and asked you to be a professional reference.`,
      ...(p.note ? [`"${p.note}"`] : []),
      "Choose how: fill a short form yourself (about 5 minutes), fill it together on a call, or book a short call with the employer. Respond from this link — no password; sign-in only to manage your submission afterwards.",
    ],
    cta: { label: "Respond to the request", href: p.link },
    note: "Nothing is shared without your consent. You can decline from the same link.",
  })),
  reminder: withHtml(rawTemplates.reminder, (p) => ({
    preheader: `A gentle reminder about the reference for ${p.candidate}.`,
    heading: `Gentle reminder: reference for ${p.candidate}`,
    paragraphs: [`A quick, polite nudge about the reference for ${p.candidate} (${p.employer}). It takes about 5 minutes, and you choose what is shared.`],
    cta: { label: "Complete the reference", href: p.link },
    note: `Can't do it? Declining from the link helps ${p.candidate} activate a backup in time.`,
  })),
  bouncedAlert: withHtml(rawTemplates.bouncedAlert, (p) => ({
    preheader: `The invite to ${p.referee} bounced.`,
    heading: `Reference invite bounced: ${p.referee}`,
    paragraphs: [`The invite to ${p.referee} <${p.email}> bounced. Check the address in your dashboard or activate your backup so your packet stays on track.`],
    cta: { label: "Open your dashboard", href: "https://refready.starterdev.com/dashboard" },
  })),
  packetReady: withHtml(rawTemplates.packetReady, (p) => ({
    preheader: `Your ${p.employer} reference packet is ready.`,
    heading: `Your ${p.employer} packet is ready`,
    paragraphs: ["Your packet is ready to share. Create or copy an expiring share link from your dashboard."],
    cta: { label: "View your packet", href: p.link },
  })),
  employerRequest: withHtml(rawTemplates.employerRequest, (p) => ({
    preheader: `${p.employer} asked for ${p.required} professional references.`,
    heading: `${p.employer} asked for ${p.required} references`,
    paragraphs: [
      `${p.employer} asked you to send ${p.required} professional references for ${p.role}.`,
      "Share a ready bench in one tap, or add references and RefReady sends the invites.",
    ],
    cta: { label: "Share your references", href: p.link },
    note: "You see the same live status the employer sees. Nothing is shared without each reference's consent.",
  })),
  bookingConfirmed: withHtml(rawTemplates.bookingConfirmed, (p) => ({
    preheader: "Your reference call is booked.",
    heading: "Reference call booked",
    paragraphs: [`Your ${p.kind === "fill_together" ? "fill-it-together call" : "employer reference call"} is booked for ${p.when} (${p.timezone}), about 15 minutes.`],
    note: "You can reschedule or cancel from your reference link.",
  })),
  referenceReceipt: withHtml(rawTemplates.referenceReceipt, (p) => ({
    preheader: `Your reference for ${p.candidate} is ${p.updated ? "updated" : "complete"} — receipt inside.`,
    heading: p.updated ? "Your reference is updated" : "Thank you — reference complete",
    paragraphs: [
      `Your reference for ${p.candidate} (${p.role} at ${p.employer}) is ${p.updated ? "updated" : "complete"}. ${p.candidate} has been notified. ${p.employer} only sees what you consented to share, through an expiring link.`,
      ...p.summary,
    ],
    cta: { label: "View what you said / make changes", href: p.link },
    note: "Secure link, expires in 30 days — keep it private, anyone with it can view your receipt. Sign in with this email to edit, withdraw consent, delete, or turn the link off.",
  })),
  referenceUpdated: withHtml(rawTemplates.referenceUpdated, (p) => ({
    preheader: `${p.referee} updated their reference.`,
    heading: `${p.referee} updated their reference`,
    paragraphs: [`${p.referee} made changes to their reference in your ${p.employer} packet.`],
    cta: { label: "View your packet", href: p.link },
  })),
};
