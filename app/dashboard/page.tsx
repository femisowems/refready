import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Shell, AppNav, StatusPill, Avatar } from "@/components/ui";
import { readyCount, daysUntil, deriveQuiet } from "@/lib/domain";
import DashboardTour from "@/components/DashboardTour";
import InfoTip, { REFERENCE_EXPLAINER } from "@/components/InfoTip";
export const dynamic = "force-dynamic";

const READINESS_STEPS = [
  { title: "Create your first packet", note: "Name the employer and role — about two minutes." },
  { title: "Add your references — two primaries and a backup", note: "RefReady sends the invites and handles consent." },
  { title: "Share the expiring link", note: "The employer opens one consented packet. References respond from a secure link." },
];

function EmptyDashboard({ firstName, email }: { firstName: string | null; email: string }) {
  return (<>
    <section className="dot-grid relative overflow-hidden rounded-xl2 bg-tint px-5 py-7 sm:px-8 sm:py-8 dark:bg-[#0B2A35] sm:px-8">
      <span className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-mint/30" aria-hidden />
      <span className="absolute -bottom-16 right-32 h-32 w-32 rounded-full bg-teal/10" aria-hidden />
      <div className="relative">
        <p className="pill">Free while in beta</p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Welcome{firstName ? `, ${firstName}` : ""}</h1>
        <p className="mt-2 max-w-xl text-muted">Your next step: create your first packet. Add two primaries and a backup, and RefReady handles invites, consent, nudges, and the expiring share link.</p>
        <Link href="/packets/new" data-tour="create" className="btn mt-5 w-full !px-6 shadow-[0_4px_14px_rgba(14,116,144,0.35)] sm:w-auto">Create your first packet <span aria-hidden="true">→</span></Link>
        <p className="mt-3 text-sm text-muted">Signed in as {email}.</p>
        <DashboardTour />
      </div>
    </section>

    <div id="packets" className="mt-6 grid scroll-mt-24 items-stretch gap-5 lg:grid-cols-2">
      <section className="card" aria-labelledby="readiness-heading" data-tour="readiness">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="readiness-heading" className="text-xl font-bold">Packet readiness <InfoTip /></h2>
            <p className="mt-1 text-sm text-muted">Three steps to references that are ready before they ask. {REFERENCE_EXPLAINER}</p>
          </div>
          <div className="relative grid h-16 w-16 shrink-0 place-items-center" role="img" aria-label="0 of 3 readiness steps done">
            <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90" aria-hidden>
              <circle cx="32" cy="32" r="27" fill="none" stroke="#E6F4F7" strokeWidth="7" />
              <circle cx="32" cy="32" r="27" fill="none" stroke="#0E7490" strokeWidth="7" strokeLinecap="round" strokeDasharray="0 169.6" />
            </svg>
            <span className="absolute font-head font-bold">0/3</span>
          </div>
        </div>
        <div className="mt-4 h-2.5 rounded-full bg-tint" role="progressbar" aria-valuenow={0} aria-valuemin={0} aria-valuemax={3} aria-label="Packet readiness">
          <div className="h-2.5 rounded-full bg-teal" style={{ width: "0%" }} />
        </div>
        <ol className="mt-5 space-y-4">
          {READINESS_STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-3" data-tour={i === 1 ? "referees" : i === 2 ? "share" : undefined}>
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 border-teal/40 text-sm font-bold text-teal" aria-hidden>{i + 1}</span>
              <div><p className="font-semibold">{s.title}</p><p className="text-sm text-muted">{s.note}</p></div>
            </li>))}
        </ol>
      </section>

      <section id="example" className="card scroll-mt-24" aria-labelledby="example-heading" data-tour="example">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 id="example-heading" className="text-xl font-bold">See what employers get <InfoTip label="About the employer view" text="A sample of the packet employers receive: confirmed contact, consent, availability and full responses as consented." /></h2>
            <p className="mt-1 text-sm text-muted">An example packet — sample data, not yours.</p>
          </div>
          <span className="pill">Example</span>
        </div>
        <div className="mt-5 rounded-xl bg-tint/60 p-4 dark:bg-[#0B2A35]">
          <div className="flex items-start justify-between gap-3">
            <div><p className="text-sm font-semibold text-teal">Northwind Health packet</p>
            <p className="font-head text-lg font-bold">2 of 2 ready</p></div>
            <span className="pill">Expires in 14 days</span>
          </div>
          <div className="mt-3 h-2.5 rounded-full bg-white dark:bg-[#12333F]" aria-hidden>
            <div className="h-2.5 rounded-full bg-teal" style={{ width: "100%" }} />
          </div>
          <ul className="mt-4 space-y-3">
            {[["Priya Nair", "Engineering Manager, BrightCart"], ["Daniel Okafor", "Product Lead, BrightCart"]].map(([name, role]) => (
              <li key={name} className="flex flex-wrap items-center gap-3">
                <Avatar name={name} />
                <div className="min-w-0 flex-1"><p className="truncate font-semibold">{name}</p>
                <p className="truncate text-sm text-muted">{role}</p></div>
                <StatusPill status="completed" />
              </li>))}
          </ul>
          <p className="mt-4 text-sm text-muted">Consent re-confirmed for Northwind Health. Honest status, expiring link, references respond from a secure link.</p>
        </div>
      </section>
    </div>

    <section className="mt-8" aria-labelledby="other-ways-heading" data-tour="other">
      <h2 id="other-ways-heading" className="text-lg font-bold">Other ways in <InfoTip label="About other ways in" text="Four doors, one packet: prepare ahead, employer asks you, People Ops sends for you, or ask a previous employer." /></h2>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <article className="card flex items-start gap-4 !p-4">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-tint text-teal" aria-hidden>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M4 6h16v12H4z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/><path d="m4 7 8 6 8-6" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/></svg>
          </span>
          <div className="min-w-0">
            <h3 className="font-bold">Employer asked you?</h3>
            <p className="mt-0.5 text-sm text-muted">Open the link they sent — or start a packet now so your bench is ready to share in one tap.</p>
            <Link className="btn-secondary mt-3 w-full !px-4 !py-2 text-sm sm:w-auto" href="/packets/new" data-tour="create" aria-label="Start: Employer asked you for references">Start <span aria-hidden="true">→</span></Link>
          </div>
        </article>
        <article className="card flex items-start gap-4 !p-4">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-tint text-teal" aria-hidden>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><circle cx="9" cy="8" r="3.5" stroke="currentColor" strokeWidth="2"/><path d="M3 20c.8-3.2 3-5 6-5s5.2 1.8 6 5M16 5.5a3.5 3.5 0 0 1 0 6M18.5 15.4c1.4.8 2.3 2.3 2.7 4.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
          </span>
          <div className="min-w-0">
            <h3 className="font-bold">People Ops?</h3>
            <p className="mt-0.5 text-sm text-muted">Send on behalf of a new hire, with candidate consent first.</p>
            <Link className="btn-secondary mt-3 w-full !px-4 !py-2 text-sm sm:w-auto" href="/people-ops/new" aria-label="Start: People Ops sends on behalf">Start <span aria-hidden="true">→</span></Link>
          </div>
        </article>
      </div>
    </section>

    <section id="activity" className="card mt-6 scroll-mt-24 !p-4" aria-labelledby="activity-heading">
      <h2 id="activity-heading" className="font-bold">Recent activity <InfoTip label="About recent activity" text="Latest status updates across your packets. Messages never include reference content." /></h2>
      <p className="mt-1 text-sm text-muted">Nothing yet — invites, responses, and packet views will show up here once your first packet is under way.</p>
    </section>
  </>);
}

export default async function Dashboard() {
  const user = await currentUser(); if (!user) redirect("/login");
  const packets = await db.packet.findMany({ where: { ownerId: user.id }, orderBy: { updatedAt: "desc" },
    include: { referees: { include: { response: true } }, shareLinks: { where: { revokedAt: null } } } });
  if (packets.length === 0) {
    const firstName = user.name?.trim().split(/\s+/)[0] || null;
    return (<Shell nav={<AppNav />}>
      <EmptyDashboard firstName={firstName} email={user.email} />
    </Shell>);
  }
  return (<Shell nav={<AppNav />}>
    <h1 id="packets" className="scroll-mt-24 text-3xl font-bold">Your packets <InfoTip label="About your packets" text="One packet per employer/role. Open a packet to add references, track readiness and share." /></h1>
    <p className="mt-1 text-muted">Signed in as {user.email}. Free while in beta.</p>
    <DashboardTour />
    <ul className="mt-8 grid gap-5 md:grid-cols-2" data-tour="readiness">{packets.map((p) => {
        const ready = readyCount(p.referees); const days = daysUntil(p.deadline);
        return (<li key={p.id} className="card" data-tour="share">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div><h2 className="text-xl font-bold">{p.employerName} packet</h2>
            <p className="text-sm text-muted">{p.roleTitle}{days !== null ? ` · ${days} days to deadline` : ""}</p></div>
            <span className="pill">{ready} of {p.requiredCount} ready</span></div>
          <div className="mt-4 h-2.5 rounded-full bg-tint"><div className="h-2.5 rounded-full bg-teal" style={{ width: `${Math.min(100, (ready / p.requiredCount) * 100)}%` }} /></div>
          <ul className="mt-4 space-y-2" data-tour="referees">{p.referees.filter((r) => r.slot !== "archived").map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span><strong>{r.name}</strong> <span className="text-muted">· {r.slot}</span></span>
              <StatusPill status={deriveQuiet(r.status, r.openedAt ?? r.inviteSentAt)} /></li>))}</ul>
          <Link href={`/packets/${p.id}`} className="btn mt-5 w-full sm:w-auto">Open packet</Link>
        </li>); })}</ul>
    <section id="activity" className="card mt-10 scroll-mt-24 !p-4" aria-labelledby="activity-heading"><h2 id="activity-heading" className="font-bold">Recent activity <InfoTip label="About recent activity" text="Latest status updates across your packets. Messages never include reference content." /></h2><p className="mt-1 text-sm text-muted">Invites, responses and packet views — open the bell in the menu for the latest updates.</p></section>
    <section className="mt-10 grid items-stretch gap-5 md:grid-cols-3" data-tour="other">
      <article className="card flex h-full flex-col border border-transparent transition hover:border-mint hover:shadow-[0_8px_28px_rgba(8,63,79,0.14)]"><h2 className="font-bold">Ask a previous employer</h2><p className="mb-5 mt-1 text-sm text-muted">Shareable reference plus private feedback only you see.</p><Link className="btn group mt-auto w-full self-start sm:w-auto !px-6 shadow-[0_4px_14px_rgba(14,116,144,0.35)] transition hover:shadow-[0_6px_18px_rgba(14,116,144,0.45)] focus-visible:ring-offset-2" href="/self-request/new" aria-label="Start: Ask a previous employer">Start <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span></Link></article>
      <article className="card flex h-full flex-col border border-transparent transition hover:border-mint hover:shadow-[0_8px_28px_rgba(8,63,79,0.14)]"><h2 className="font-bold">Employer asked you?</h2><p className="mb-5 mt-1 text-sm text-muted">Open the link they sent — or start a packet now so your bench is ready to share in one tap.</p><Link className="btn group mt-auto w-full self-start sm:w-auto !px-6 shadow-[0_4px_14px_rgba(14,116,144,0.35)] transition hover:shadow-[0_6px_18px_rgba(14,116,144,0.45)] focus-visible:ring-offset-2" href="/packets/new" data-tour="create" aria-label="Start: Employer asked you for references">Start <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span></Link></article>
      <article className="card flex h-full flex-col border border-transparent transition hover:border-mint hover:shadow-[0_8px_28px_rgba(8,63,79,0.14)]"><h2 className="font-bold">People Ops?</h2><p className="mb-5 mt-1 text-sm text-muted">Send on behalf of a new hire, with candidate consent first.</p><Link className="btn group mt-auto w-full self-start sm:w-auto !px-6 shadow-[0_4px_14px_rgba(14,116,144,0.35)] transition hover:shadow-[0_6px_18px_rgba(14,116,144,0.45)] focus-visible:ring-offset-2" href="/people-ops/new" aria-label="Start: People Ops sends on behalf">Start <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span></Link></article>
    </section>
  </Shell>);
}
