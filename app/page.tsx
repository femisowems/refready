import Link from "next/link";
import { Shell } from "@/components/ui";
import PacketPreview from "@/components/PacketPreview";
import RefereeChoices from "@/components/RefereeChoices";

const FAQS = [
  ["Is RefReady a background check?", "No. RefReady confirms contact details, consent, and availability directly with each referee. Employers still run their own reference process. Badges say exactly what was confirmed — nothing more."],
  ["Do referees need an account?", "No. Referees open a secure, expiring link, choose how to respond (quick form, written form, fill-it-together call, or employer call), and consent to exactly what is shared. No password, ever."],
  ["What does it cost?", "Free while in beta — no card required. Pricing may come later; referees and employers never pay to open a shared packet."],
  ["Who sees what?", "The candidate sees live status. The employer sees only what each referee consented to share, through an expiring, revocable link. Private feedback to the candidate never enters a packet unless the referee explicitly opts in."],
  ["What if a referee goes quiet?", "RefReady nudges politely, flags bounced emails immediately, and keeps a consented backup on the bench so one quiet referee cannot sink an offer."],
];
export default function Landing() {
  return (<Shell footer="full" nav={<nav className="flex flex-wrap items-center gap-2 text-sm font-semibold">
      <Link className="btn-secondary !px-4 !py-2" href="/employer/new">For employers</Link>
      <Link className="btn-secondary !px-4 !py-2" href="/login">Sign in</Link>
      <Link className="btn !px-4 !py-2" href="/login">Build my packet — free</Link></nav>}>
    <div className="relative">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[2rem] bg-tint dark:bg-[#0E2A35]">
        <div className="dot-grid absolute inset-0" />
        <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#CDE9F1] dark:bg-[#12333F]" />
        <div className="absolute -right-20 top-40 h-80 w-80 rounded-full bg-mint/25" />
        <div className="absolute -bottom-32 left-1/3 h-64 w-64 rounded-full bg-white/70 dark:bg-white/5" />
      </div>
    <section className="relative mx-auto max-w-3xl px-4 pt-12 text-center sm:pt-16">
      <p className="pill">Free while in beta — no card required</p>
      <h1 className="mt-5 text-4xl font-extrabold leading-tight sm:text-6xl">References, <span className="text-teal">ready</span> before they ask.</h1>
      <p className="mx-auto mt-5 max-w-2xl text-lg text-muted">Collect consent, correct contact details, availability, and a backup reference — then share one expiring packet your employer can actually use.</p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link href="/login" className="btn">Build my packet — free</Link>
        <Link href="/employer/new" className="btn-secondary">Ask a candidate for references</Link>
      </div>
      <p className="mt-4 text-sm text-muted">No referee account. No public profile. You control who sees what, and for how long.</p>
    </section>
    <div className="relative mx-auto mt-12 max-w-4xl px-4 pb-14"><PacketPreview /></div>
    </div>

    <section id="about" className="mt-16 grid scroll-mt-8 gap-6 md:grid-cols-3" aria-label="The scramble">
      {[["Named, but never asked", "Consent is captured first, scoped to the employer and role — never assumed."],
        ["Wrong number, old email", "Referees confirm their own listing details. Bounces alert you immediately."],
        ["One goes quiet", "Polite nudges, honest status, and a consented backup ready to activate."]].map(([t, d]) => (
        <article key={t} className="card !bg-tint dark:!bg-[#102A33]"><h2 className="text-lg font-bold">{t}</h2><p className="mt-2 text-muted">{d}</p></article>))}
    </section>

    <section id="how-it-works" className="mt-16 scroll-mt-8 rounded-[2rem] bg-tint p-6 dark:bg-[#0E2A35] sm:p-10" aria-label="How it works">
      <h2 className="text-3xl font-bold">One packet, four doors in</h2>
      <ol className="mt-6 grid gap-6 md:grid-cols-2">
        {[["Candidate prepares ahead", "Build a bench of primaries plus a backup before an offer lands.", "/login"],
          ["Employer asks the candidate", "People Ops sends one link; the candidate shares a ready bench or adds referees in about two minutes.", "/employer/new"],
          ["People Ops sends on behalf", "Employer-initiated, with candidate consent first and shared live status for both sides.", "/people-ops/new"],
          ["Ask a previous employer", "Request a shareable reference plus private feedback only you can see.", "/self-request/new"]].map(([t, d, href], idx) => (
          <li key={t} className="card flex h-full flex-col border border-transparent transition hover:border-mint hover:shadow-[0_8px_28px_rgba(8,63,79,0.14)]"><p className="font-head text-3xl font-extrabold text-teal">{idx + 1}</p>
            <h3 className="mt-2 text-lg font-bold">{t}</h3><p className="mb-5 mt-1 text-muted">{d}</p>
            <Link href={href} aria-label={`Start: ${t}`} className="btn group mt-auto self-start !px-6 shadow-[0_4px_14px_rgba(14,116,144,0.35)] transition hover:shadow-[0_6px_18px_rgba(14,116,144,0.45)] focus-visible:ring-offset-2">Start <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span></Link></li>))}
      </ol>
    </section>

    <section className="mt-16" aria-label="Referee choices">
      <h2 className="text-3xl font-bold">Referees choose how to respond</h2>
      <p className="mt-2 max-w-2xl text-muted">No account, no password, no chasing. Every path takes about 5 minutes and ends with explicit, scoped consent.</p>
      <div className="mt-6"><RefereeChoices /></div>
    </section>

    <section id="for-employers" className="mt-16 scroll-mt-8 rounded-xl2 bg-teal-deep p-6 text-white sm:p-10" aria-label="For employers">
      <h2 className="text-3xl font-bold">For employers: stop chasing references</h2>
      <p className="mt-3 max-w-2xl text-[#BFE6EF]">Send one request link. See invited, opened, completed, and unreachable status live. Receive a consented, expiring packet with a call guide — no accounts for referees, no spreadsheet archaeology.</p>
      <Link href="/employer/new" className="btn mt-6 !bg-mint !text-teal-deep">Ask a candidate for references</Link>
    </section>

    <section id="faq" className="mx-auto mt-16 max-w-3xl scroll-mt-8" aria-label="FAQ">
      <h2 className="text-3xl font-bold">Questions</h2>
      <div className="mt-6 space-y-3">{FAQS.map(([q, a]) => (
        <details key={q} className="card !bg-tint dark:!bg-[#102A33]"><summary className="cursor-pointer font-bold">{q}</summary>
        <p className="mt-2 text-muted">{a}</p></details>))}</div>
    </section>
  </Shell>);
}
