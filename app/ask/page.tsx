import Link from "next/link";
import NudgeButton from "@/components/NudgeButton";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Shell, AppNav, StatusPill, Avatar } from "@/components/ui";
import { deriveQuiet } from "@/lib/domain";
import {} from "@/app/actions";
import InfoTip, { REFERENCE_EXPLAINER } from "@/components/InfoTip";
export const dynamic = "force-dynamic";

const DOORS = [
  ["Ask a previous employer", "Shareable reference plus private feedback only you see.", "/self-request/new"],
  ["Employer asked you?", "Open the link they sent, or start a packet so your bench is ready.", "/employer/new"],
  ["People Ops?", "Send on behalf of a new hire, candidate consent first.", "/people-ops/new"],
] as const;

export default async function AskPage() {
  const user = await currentUser(); if (!user) redirect("/login");
  const packets = await db.packet.findMany({ where: { ownerId: user.id, status: { not: "archived" } }, orderBy: { updatedAt: "desc" },
    include: { referees: { where: { slot: { not: "archived" } }, orderBy: { createdAt: "asc" } } } });
  const waiting = packets.flatMap((p) => p.referees.filter((r) => r.status !== "completed").map((r) => ({ r, p })));
  return (<Shell nav={<AppNav />}>
    <h1 className="text-3xl font-bold">Ask <InfoTip /></h1>
    <p className="mt-1 max-w-xl text-muted">{REFERENCE_EXPLAINER}</p>

    <section id="add" className="card mt-6 scroll-mt-24">
      <h2 className="text-xl font-bold">Add a reference <InfoTip /></h2>
      {packets.length === 0 ? (<>
        <p className="mt-1 text-sm text-muted">Create a packet first — then add two primaries and a backup.</p>
        <Link href="/packets/new" className="btn mt-4 w-full sm:w-auto">Create a packet</Link></>)
      : (<>
        <p className="mt-1 text-sm text-muted">Pick the packet they&apos;ll vouch for. Invites and consent are handled for you.</p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">{packets.map((p) => (
          <li key={p.id}><Link href={`/packets/${p.id}`} className="flex min-h-[44px] flex-col rounded-xl bg-tint/60 px-4 py-3 hover:bg-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-teal dark:bg-[#0B2A35]">
            <span className="font-head font-bold">{p.employerName} packet</span>
            <span className="text-sm text-muted">{p.roleTitle} · {p.referees.length} reference{p.referees.length === 1 ? "" : "s"} so far →</span>
          </Link></li>))}</ul>
        <Link href="/packets/new" className="btn-secondary mt-4 w-full sm:w-auto">+ New packet</Link></>)}
    </section>

    <section className="mt-6 grid gap-4 sm:grid-cols-3" aria-label="Other ways to ask">
      {DOORS.map(([title, desc, href]) => (
        <article key={title} className="card flex flex-col">
          <h2 className="font-bold">{title}</h2><p className="mb-4 mt-1 text-sm text-muted">{desc}</p>
          <Link href={href} className="btn mt-auto w-full sm:w-auto" aria-label={`Start: ${title}`}>Start →</Link>
        </article>))}
    </section>

    <section id="waiting" className="mt-8 scroll-mt-24" aria-labelledby="waiting-heading">
      <h2 id="waiting-heading" className="text-xl font-bold">Waiting on <InfoTip label="About waiting" text="References who have not completed yet. Nudges are capped at 3 total, one per day; no response in 14 days auto-archives." /></h2>
      {waiting.length === 0
        ? <p className="card mt-3 text-muted">Nobody outstanding — everyone you&apos;ve asked has completed, or you haven&apos;t asked yet.</p>
        : <ul className="mt-3 space-y-3">{waiting.map(({ r, p }) => (
          <li key={r.id} className="card flex flex-wrap items-center gap-3 !p-4">
            <Avatar name={r.name} completed={r.status === "completed"} />
            <div className="min-w-0 flex-1">
              <p className="font-bold">{r.name} <span className="text-sm font-medium capitalize text-muted">· {r.slot}</span></p>
              <p className="break-all text-sm text-muted">{r.email} · {p.employerName} — {p.roleTitle}</p>
            </div>
            <StatusPill status={deriveQuiet(r.status, r.openedAt ?? r.inviteSentAt)} />
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              {r.status !== "declined" && <NudgeButton refereeId={r.id} lastNudgeAt={r.lastNudgeAt?.toISOString() ?? null} nudgeCount={r.nudgeCount} />}
              <Link href={`/packets/${p.id}`} className="btn-secondary w-full !py-2 sm:w-auto">Open packet</Link>
            </div>
          </li>))}</ul>}
    </section>
  </Shell>);
}
