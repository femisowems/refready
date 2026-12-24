import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Shell, AppNav, StatusPill } from "@/components/ui";
import { readyCount, daysUntil, deriveQuiet } from "@/lib/domain";
export const dynamic = "force-dynamic";
export default async function Dashboard() {
  const user = await currentUser(); if (!user) redirect("/login");
  const packets = await db.packet.findMany({ where: { ownerId: user.id }, orderBy: { updatedAt: "desc" },
    include: { referees: { include: { response: true } }, shareLinks: { where: { revokedAt: null } } } });
  return (<Shell nav={<AppNav />}>
    <h1 className="text-3xl font-bold">Your packets</h1>
    <p className="mt-1 text-muted">Signed in as {user.email}. Free while in beta.</p>
    {packets.length === 0 ? (<section className="card mt-8 text-center">
      <h2 className="text-xl font-bold">No packets yet</h2>
      <p className="mx-auto mt-2 max-w-md text-muted">Create your first packet, add two primaries and a backup, and RefReady handles invites, consent, nudges, and the expiring share link.</p>
      <Link href="/packets/new" className="btn mt-5">Create a packet</Link></section>)
    : (<ul className="mt-8 grid gap-5 md:grid-cols-2">{packets.map((p) => {
        const ready = readyCount(p.referees); const days = daysUntil(p.deadline);
        return (<li key={p.id} className="card">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div><h2 className="text-xl font-bold">{p.employerName} packet</h2>
            <p className="text-sm text-muted">{p.roleTitle}{days !== null ? ` · ${days} days to deadline` : ""}</p></div>
            <span className="pill">{ready} of {p.requiredCount} ready</span></div>
          <div className="mt-4 h-2.5 rounded-full bg-tint"><div className="h-2.5 rounded-full bg-teal" style={{ width: `${Math.min(100, (ready / p.requiredCount) * 100)}%` }} /></div>
          <ul className="mt-4 space-y-2">{p.referees.filter((r) => r.slot !== "archived").map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span><strong>{r.name}</strong> <span className="text-muted">· {r.slot}</span></span>
              <StatusPill status={deriveQuiet(r.status, r.openedAt ?? r.inviteSentAt)} /></li>))}</ul>
          <Link href={`/packets/${p.id}`} className="btn mt-5">Open packet</Link>
        </li>); })}</ul>)}
    <section className="mt-10 grid gap-5 md:grid-cols-3">
      <article className="card flex h-full flex-col border border-transparent transition hover:border-mint hover:shadow-[0_8px_28px_rgba(8,63,79,0.14)]"><h2 className="font-bold">Ask a previous employer</h2><p className="mb-5 mt-1 text-sm text-muted">Shareable reference plus private feedback only you see.</p><Link className="btn group mt-auto self-start !px-6 shadow-[0_4px_14px_rgba(14,116,144,0.35)] transition hover:shadow-[0_6px_18px_rgba(14,116,144,0.45)] focus-visible:ring-offset-2" href="/self-request/new" aria-label="Start: Ask a previous employer">Start <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span></Link></article>
      <article className="card"><h2 className="font-bold">Employer asked you?</h2><p className="mt-1 text-sm text-muted">Open the link they sent to share your bench in one tap.</p></article>
      <article className="card flex h-full flex-col border border-transparent transition hover:border-mint hover:shadow-[0_8px_28px_rgba(8,63,79,0.14)]"><h2 className="font-bold">People Ops?</h2><p className="mb-5 mt-1 text-sm text-muted">Send on behalf of a new hire, with candidate consent first.</p><Link className="btn group mt-auto self-start !px-6 shadow-[0_4px_14px_rgba(14,116,144,0.35)] transition hover:shadow-[0_6px_18px_rgba(14,116,144,0.45)] focus-visible:ring-offset-2" href="/people-ops/new" aria-label="Start: People Ops sends on behalf">Start <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span></Link></article>
    </section>
  </Shell>);
}
