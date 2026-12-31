"use client";
import { useState } from "react";

const FAQS: [string, string][] = [
  ["Is RefReady a background check?",
   "Your references are the people who'll vouch for your work — usually a former manager, client, or senior teammate, and we ask their permission first. RefReady confirms contact details, consent, and availability directly with each reference — nothing more. Employers still run their own reference process, and every badge says exactly what was confirmed."],
  ["Do my references need an account?",
   "No password to respond. They open a secure, expiring link, choose how to respond, and consent to exactly what gets shared. Sign-in is only needed afterwards if they want to edit, withdraw, or delete their submission."],
  ["How long does it take them?",
   "About 5 minutes. They can tap through quick questions, write short answers, fill it in together with you on a call, or book a short call with the employer instead."],
  ["What does it cost?",
   "Free while in beta — no card required. If pricing comes later, your references and employers will still never pay to open a shared packet."],
  ["Who sees what?",
   "You see live status, not their answers — a reference is private from the person it is about unless the author ticks “Public feedback/reference”. The employer sees only what each reference consented to share, through an expiring, revocable link. Private feedback you explicitly requested in a self-request is the one exception, and the author is told you will read it."],
  ["Can I reuse my packet for another employer?",
   "Yes — your bench carries over, but consent is re-confirmed per employer and role before anything is shared again. Reuse never silently re-shares."],
  ["What if a reference goes quiet?",
   "RefReady nudges politely, flags bounced emails immediately, and keeps a consented backup on the bench — so one quiet reference cannot sink an offer."],
  ["What if the employer wants a call?",
   "Your references can book a 15-minute call with the employer from their link, with timezone-explicit times. The packet includes a call guide so the conversation stays focused."],
  ["What if a reference is lukewarm or negative?",
   "They should be honest and job-related. The candidate cannot read it (unless the author opts public), the employer sees it in the packet, and there is no candidate retaliation path in RefReady. Authors can edit, withdraw, or delete from their receipt link, or contact us."],
];

export default function Faq({ limit }: { limit?: number } = {}) {
  const [open, setOpen] = useState(0);
  return (
    <div className="space-y-3">
      {(limit ? FAQS.slice(0, limit) : FAQS).map(([q, a], i) => {
        const isOpen = open === i;
        return (
          <div key={q} className="overflow-hidden rounded-2xl bg-white shadow-[0_2px_16px_rgba(8,63,79,0.08)] dark:bg-[#102A33] dark:shadow-none">
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`faq-panel-${i}`}
                id={`faq-button-${i}`}
                onClick={() => setOpen(isOpen ? -1 : i)}
                className="flex min-h-[52px] w-full items-center justify-between gap-4 px-5 py-4 text-left font-head text-base font-bold text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal dark:text-[#E6F4F7] sm:text-lg"
              >
                {q}
                <span aria-hidden className={`grid h-8 w-8 shrink-0 place-items-center rounded-full bg-tint text-teal transition-transform duration-200 dark:bg-[#12333F] ${isOpen ? "rotate-45" : ""}`}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M12 4v16M4 12h16" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
                </span>
              </button>
            </h3>
            {isOpen && (
              <div id={`faq-panel-${i}`} role="region" aria-labelledby={`faq-button-${i}`} className="px-5 pb-5">
                <p className="leading-relaxed text-muted dark:text-[#BFE6EF]">{a}</p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
