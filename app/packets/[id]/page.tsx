import { redirect, notFound } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Shell, AppNav, StatusPill, Avatar } from "@/components/ui";
import { readyCount, readinessChecklist, deriveQuiet, isPersonalEmail } from "@/lib/domain";
import InfoTip from "@/components/InfoTip";
import { addReferee, nudgeReferee, activateBackup, archiveReferee, createShare, revokeShare } from "@/app/actions";
export const dynamic = "force-dynamic";
export default async function PacketPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ share?: string }> }) {
  const user = await currentUser(); if (!user) redirect("/login");
  const { id } = await params; const { share } = await searchParams;
  const packet = await db.packet.findFirst({ where: { id, ownerId: user.id },
    include: { referees: { include: { response: true, bookings: true }, orderBy: { createdAt: "asc" } },
      shareLinks: { orderBy: { createdAt: "desc" } }, activities: { orderBy: { createdAt: "desc" }, take: 12 } } });
  if (!packet) notFound();
  const ready = readyCount(packet.referees);
  const activeShares = packet.shareLinks.filter((x) => !x.revokedAt && x.expiresAt > new Date());
  const checklist = readinessChecklist(packet.referees, packet.requiredCount, activeShares.length > 0);
  return (<Shell nav={<AppNav active="packets" />}>
    <p className="font-semibold text-teal">{packet.employerName} packet{packet.kind === "self_request" ? " · self-request" : ""}</p>
    <h1 className="text-3xl font-bold">{ready} of {packet.requiredCount} ready</h1>
    <p className="mt-1 text-muted">{packet.roleTitle}{packet.deadline ? ` · deadline ${packet.deadline.toLocaleDateString()}` : ""}</p>
    <div className="mt-4 h-2.5 max-w-xl rounded-full bg-tint"><div className="h-2.5 rounded-full bg-teal" style={{ width: `${Math.min(100, (ready / packet.requiredCount) * 100)}%` }} /></div>
    {share && <p className="card mt-6 break-all" role="status"><strong>Share link (copy now — shown once):</strong><br /><a className="text-teal underline" href={share}>{share}</a></p>}

    <section className="mt-8 grid gap-5 lg:grid-cols-[1.6fr_1fr]">
      <div className="space-y-4">
        {packet.referees.map((r) => { const status = deriveQuiet(r.status, r.openedAt ?? r.inviteSentAt); return (
          <article key={r.id} className="card">
            <div className="flex flex-wrap items-start gap-3"><Avatar name={r.name} />
              <div className="min-w-0 flex-1"><p className="font-bold">{r.name} <span className="text-sm font-medium capitalize text-muted">{r.slot}</span></p>
              <p className="mt-1"><StatusPill status={status} /></p>
              <p className="mt-1 text-sm text-muted">{[r.title, r.company].filter(Boolean).join(", ") || r.relationship || ""}</p>
              <p className="break-all text-sm text-muted">{r.email}{isPersonalEmail(r.email) ? " · personal email (labelled honestly in packet)" : " · work email"}{r.response?.confirmedPhone || r.phone ? " · phone on file" : " · no phone yet"}</p>
              {r.declineReason && <p className="text-sm text-muted">Declined: {r.declineReason}</p>}
              {r.bookings.filter((b) => b.status === "booked").map((b) => <p key={b.id} className="text-sm text-muted">📅 {b.kind === "fill_together" ? "Fill-together call" : "Employer call"}: {b.startsAt.toLocaleString()} ({b.timezone})</p>)}
              {r.response?.privateFeedback && <details className="mt-2 rounded-xl bg-tint p-3 text-sm dark:bg-[#12333F]"><summary className="cursor-pointer font-semibold">Private feedback (only you see this)</summary><p className="mt-1">{r.response.privateFeedback}</p></details>}
              </div></div>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap [&_form]:w-full sm:[&_form]:w-auto [&_button]:w-full sm:[&_button]:w-auto">
              {r.status !== "completed" && r.status !== "declined" && <form action={nudgeReferee}><input type="hidden" name="refereeId" value={r.id} /><button className="btn-secondary !py-2" type="submit">Send nudge</button></form>}
              {r.slot === "backup" && <form action={activateBackup}><input type="hidden" name="refereeId" value={r.id} /><button className="btn !py-2" type="submit">Activate as primary</button></form>}
              <form action={archiveReferee}><input type="hidden" name="refereeId" value={r.id} /><button className="btn-secondary !py-2" type="submit">{r.slot === "archived" ? "Restore to bench" : "Archive"}</button></form>
            </div>
          </article>); })}
        {packet.referees.length === 0 && <p className="card text-muted">No references yet. Add two primaries and a backup below.</p>}

        <form action={addReferee} className="card space-y-4">
          <h2 className="text-xl font-bold">Add a reference <InfoTip /></h2>
          <p className="text-sm text-muted">The people who&apos;ll vouch for your work — usually a former manager, client, or senior teammate. We ask their permission first.</p>
          <input type="hidden" name="packetId" value={packet.id} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="name">Full name</label><input id="name" name="name" required className="input" /></div>
            <div><label className="label" htmlFor="email">Email</label><input id="email" name="email" type="email" required className="input" /></div>
            <div><label className="label" htmlFor="title">Title</label><input id="title" name="title" className="input" /></div>
            <div><label className="label" htmlFor="company">Company</label><input id="company" name="company" className="input" /></div>
            <div><label className="label" htmlFor="relationship">Relationship</label><input id="relationship" name="relationship" className="input" placeholder="Direct manager, 2022–2024" /></div>
            <div><label className="label" htmlFor="slot">Slot</label><select id="slot" name="slot" className="input"><option value="primary">Primary</option><option value="backup">Backup</option></select></div>
          </div>
          <div><label className="label" htmlFor="personalNote">Personal note (optional)</label>
          <textarea id="personalNote" name="personalNote" rows={3} className="input" placeholder={`Hi — I'm a finalist for ${packet.roleTitle} at ${packet.employerName}. Would you be willing to be a reference? About 5 minutes, no account, nothing shared without your permission.`} /></div>
          <button className="btn w-full sm:w-auto" type="submit">Add &amp; send invite</button>
          <p className="text-sm text-muted">In dev (no Postmark token) the invite link is logged to the server console and recorded in email events.</p>
        </form>
      </div>

      <aside className="space-y-5">
        <section className="card"><h2 className="font-bold">Readiness checklist</h2>
          <ul className="mt-3 space-y-2 text-sm">{checklist.map((c) => (
            <li key={c.label} className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <span>{c.done ? "✓" : "○"} {c.label}</span>
              {c.done ? <span className="pill">Done</span> : <span className="text-muted">{c.detail}</span>}</li>))}</ul></section>

        <form action={createShare} className="card space-y-3">
          <h2 className="font-bold">Share with employer</h2>
          <input type="hidden" name="packetId" value={packet.id} />
          <div><label className="label" htmlFor="recipientName">Recipient name</label><input id="recipientName" name="recipientName" className="input" placeholder="Samira Patel" /></div>
          <div><label className="label" htmlFor="recipientEmail">Recipient email</label><input id="recipientEmail" name="recipientEmail" type="email" className="input" /></div>
          <div><label className="label" htmlFor="days">Link expires in</label>
          <select id="days" name="days" className="input" defaultValue="14"><option value="7">7 days</option><option value="14">14 days</option><option value="30">30 days</option></select></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="showBackup" className="h-5 w-5" /> Show backup in packet</label>
          <button className="btn w-full" type="submit" disabled={ready === 0}>Create expiring share link</button>
          {ready === 0 && <p className="text-sm text-muted">Available once at least one primary completes.</p>}
        </form>

        <section className="card"><h2 className="font-bold">Share links</h2>
          {packet.shareLinks.length === 0 ? <p className="mt-2 text-sm text-muted">None yet.</p> :
          <ul className="mt-3 space-y-3 text-sm">{packet.shareLinks.map((x) => (
            <li key={x.id} className="flex flex-col items-start gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <span>{x.recipientName ?? "Employer"} · {x.viewCount} views · expires {x.expiresAt.toLocaleDateString()}{x.revokedAt ? " · revoked" : ""}</span>
              {!x.revokedAt && <form action={revokeShare}><input type="hidden" name="shareId" value={x.id} /><button className="btn-secondary !min-h-[44px] !px-4 !py-2" type="submit">Revoke</button></form>}
            </li>))}</ul>}</section>

        <section className="card"><h2 className="font-bold">Activity</h2>
          <ul className="mt-3 space-y-2 text-sm text-muted">{packet.activities.map((a) => (
            <li key={a.id}>{a.message} <span>· {a.createdAt.toLocaleString()}</span></li>))}</ul></section>
      </aside>
    </section>
  </Shell>);
}
