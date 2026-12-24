import { db } from "./db";

// Postmark adapter with console fallback. No token configured => email is
// logged (dev) and recorded as an EmailEvent with provider "console".
export async function sendEmail(opts: { to: string; subject: string; text: string; template: string; refereeId?: string }) {
  const token = process.env.POSTMARK_SERVER_TOKEN;
  let provider = "console"; let status = "sent"; let detail: string | undefined;
  if (token) {
    provider = "postmark";
    try {
      const res = await fetch("https://api.postmarkapp.com/email", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json", "X-Postmark-Server-Token": token },
        body: JSON.stringify({ From: process.env.POSTMARK_FROM_EMAIL ?? "RefReady <hello@example.com>", To: opts.to, Subject: opts.subject, TextBody: opts.text, MessageStream: "outbound" }),
      });
      if (!res.ok) { status = "failed"; detail = `Postmark ${res.status}`; }
    } catch (e) { status = "failed"; detail = String(e); }
  } else {
    console.log(`\n[email:${opts.template}] To: ${opts.to}\nSubject: ${opts.subject}\n${opts.text}\n`);
  }
  await db.emailEvent.create({ data: { toEmail: opts.to, template: opts.template, provider, status, detail, refereeId: opts.refereeId } }).catch(() => {});
  return { provider, status };
}

export const templates = {
  magicLink: (link: string) => ({ subject: "Your RefReady sign-in link", text: `Sign in to RefReady:\n${link}\n\nThis link expires in 30 minutes and can be used once. If you did not request it, ignore this email.` }),
  refereeInvite: (p: { candidate: string; employer: string; role: string; link: string; note?: string }) => ({
    subject: `${p.candidate} asked you to be a reference`,
    text: `Hi,\n\n${p.candidate} is a finalist for ${p.role} at ${p.employer} and asked you to be a professional reference.\n${p.note ? `\n"${p.note}"\n` : ""}\nRefReady lets you choose how: fill a short form yourself (about 5 minutes), fill it together on a call, or book a short call with the employer. No account, no password.\n\n${p.link}\n\nNothing is shared without your consent. You can decline from the same link.` }),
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
    text: `${p.employer} asked you to send ${p.required} professional references for ${p.role}.\n\nShare a ready bench in one tap, or add referees and RefReady sends the invites:\n${p.link}\n\nYou see the same live status the employer sees. Nothing is shared without each referee's consent.` }),
  bookingConfirmed: (p: { kind: string; when: string; timezone: string }) => ({
    subject: "Reference call booked",
    text: `Your ${p.kind === "fill_together" ? "fill-it-together call" : "employer reference call"} is booked for ${p.when} (${p.timezone}), about 15 minutes. You can reschedule or cancel from your referee link.` }),
};
