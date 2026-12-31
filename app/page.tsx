import Link from "next/link";
import { Shell } from "@/components/ui";
import PacketPreview from "@/components/PacketPreview";
import RefereeChoices from "@/components/RefereeChoices";
import Faq from "@/components/Faq";
import InfoTip, { REFERENCE_EXPLAINER } from "@/components/InfoTip";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";

export default async function Landing({ searchParams }: { searchParams: Promise<{ signed_out?: string }> }) {
  const { signed_out } = await searchParams;
  if (!signed_out) {
    const user = await currentUser().catch(() => null);
    if (user) redirect("/dashboard");
  }
  return (<Shell footer="full" nav={<nav className="flex flex-wrap items-center gap-2 text-sm font-semibold">
      <Link className="btn-secondary !px-4 !py-2" href="/employer/new">For employers</Link>
      <Link className="btn-secondary !px-4 !py-2" href="/login">Sign in</Link>
      <Link className="btn !px-4 !py-2" href="/login">Build my packet — free</Link></nav>}>
    {signed_out && <p role="status" className="mx-auto mb-6 max-w-xl rounded-full bg-tint px-5 py-3 text-center font-semibold text-teal-deep dark:bg-[#12333F] dark:text-[#E6F4F7]">You are signed out. See you soon.</p>}
    <div className="relative">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[2rem] bg-tint dark:bg-[#0E2A35]">
        <div className="dot-grid absolute inset-0" />
        <div className="rr-drift absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#CDE9F1] dark:bg-[#12333F]" />
        <div className="rr-drift-alt absolute -right-20 top-40 h-80 w-80 rounded-full bg-mint/25" />
        <div className="rr-drift absolute -bottom-32 left-1/3 h-64 w-64 rounded-full bg-white/70 dark:bg-white/5" />
      </div>
    <section className="relative mx-auto max-w-3xl px-4 pt-12 text-center sm:pt-16">
      <p className="pill">Free while in beta — no card required</p>
      <h1 className="mt-5 text-[2.35rem] font-extrabold leading-[1.08] sm:text-6xl sm:leading-tight">References, <span className="text-teal">ready</span> before they ask.</h1>
      <p className="mx-auto mt-5 max-w-2xl text-lg text-muted">Collect consent, correct contact details, availability, and a backup reference — then share one expiring packet your employer can actually use.</p>
      <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row sm:flex-wrap">
        <Link href="/login" className="btn w-full sm:w-auto">Build my packet — free</Link>
        <Link href="/employer/new" className="btn-secondary w-full sm:w-auto">Ask a candidate for references</Link>
      </div>
      <p className="mt-4 text-sm text-muted">Your references respond from a secure link — sign-in only if they want to manage their submission. No public profile. You control who sees what, and for how long.</p>
    </section>
    <div className="relative mx-auto mt-12 max-w-4xl px-4 pb-14"><PacketPreview /></div>
    </div>

    <section id="about" className="mt-16 grid scroll-mt-8 gap-6 md:grid-cols-3" aria-label="The scramble">
      {[["Named, but never asked", "Consent is captured first, scoped to the employer and role — never assumed."],
        ["Wrong number, old email", "Your references confirm their own listing details. Bounces alert you immediately."],
        ["One goes quiet", "Polite nudges, honest status, and a consented backup ready to activate."]].map(([t, d]) => (
        <article key={t} className="card !bg-tint dark:!bg-[#102A33]"><h2 className="text-lg font-bold">{t}</h2><p className="mt-2 text-muted">{d}</p></article>))}
    </section>

    <section id="how-it-works" className="mt-16 scroll-mt-8 rounded-[2rem] bg-tint p-5 sm:p-10 dark:bg-[#0E2A35] sm:p-10" aria-label="How it works">
      <h2 className="text-3xl font-bold">One packet, four doors in</h2>
      <ol className="mt-6 grid gap-6 md:grid-cols-2">
        {[["Candidate prepares ahead", "Build a bench of primaries plus a backup before an offer lands.", "/login"],
          ["Employer asks the candidate", "People Ops sends one link; the candidate shares a ready bench or adds references in about two minutes.", "/employer/new"],
          ["People Ops sends on behalf", "Employer-initiated, with candidate consent first and shared live status for both sides.", "/people-ops/new"],
          ["Ask a previous employer", "Request a shareable reference plus private feedback only you can see.", "/self-request/new"]].map(([t, d, href], idx) => (
          <li key={t} className="card flex h-full flex-col border border-transparent transition hover:border-mint hover:shadow-[0_8px_28px_rgba(8,63,79,0.14)]"><p className="font-head text-3xl font-extrabold text-teal">{idx + 1}</p>
            <h3 className="mt-2 text-lg font-bold">{t}</h3><p className="mb-5 mt-1 text-muted">{d}</p>
            <Link href={href} aria-label={`Start: ${t}`} className="btn group mt-auto w-full self-start sm:w-auto !px-6 shadow-[0_4px_14px_rgba(14,116,144,0.35)] transition hover:shadow-[0_6px_18px_rgba(14,116,144,0.45)] focus-visible:ring-offset-2">Start <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span></Link></li>))}
      </ol>
    </section>

    <section id="reference-choices" className="mt-16 scroll-mt-8" aria-label="Reference choices">
      <h2 className="text-3xl font-bold">Your references choose how to respond <InfoTip /></h2>
      <p className="mt-2 max-w-2xl font-medium text-teal-deep dark:text-[#BFE6EF]">{REFERENCE_EXPLAINER}</p>
      <p className="mt-2 max-w-2xl text-muted">Respond from a secure link — no password, no chasing. Sign-in is only for managing a submission afterwards. Every path takes about 5 minutes and ends with explicit, scoped consent.</p>
      <div className="mt-6"><RefereeChoices /></div>
    </section>

    <section id="for-employers" className="mt-16 scroll-mt-8 rounded-xl2 bg-teal-deep p-6 text-white sm:p-10" aria-label="For employers">
      <h2 className="text-3xl font-bold">For employers: stop chasing references</h2>
      <p className="mt-3 max-w-2xl text-[#BFE6EF]">Send one request link. See invited, opened, completed, and unreachable status live. Receive a consented, expiring packet with a call guide — references respond from a secure link, no spreadsheet archaeology.</p>
      <Link href="/employer/new" className="btn mt-6 !bg-mint !text-teal-deep">Ask a candidate for references</Link>
    </section>

    <section id="faq" className="mx-auto mt-16 max-w-3xl scroll-mt-8" aria-label="FAQ">
      <h2 className="text-3xl font-bold">Questions, answered</h2>
      <p className="mt-2 text-muted">The short version: consent first, references respond from a secure link, free while in beta.</p>
      <div className="mt-6"><Faq limit={4} /></div>
      <p className="mt-6"><Link className="btn-secondary" href="/faq">See all questions →</Link></p>
      <p className="mt-6 text-muted">Still curious? <Link className="inline-flex min-h-[44px] items-center font-semibold text-teal underline" href="/contact">Contact us</Link> — we read everything.</p>
    </section>
  </Shell>);
}
