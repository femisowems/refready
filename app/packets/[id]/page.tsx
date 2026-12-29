import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Shell, AppNav, StatusPill, Avatar, completedCardClass } from "@/components/ui";
import { readyCount, readinessChecklist, deriveQuiet, isPersonalEmail } from "@/lib/domain";
import { readinessPercent, deadlineLabel, relativeTime, fmtDateTime, KIND_LABEL, nextBestAction, shareStatus, parseStrengths } from "@/lib/packet-detail";
import InfoTip from "@/components/InfoTip";
import NudgeButton from "@/components/NudgeButton";
import CopyButton from "@/components/CopyButton";
import { addReferee, activateBackup, archiveReferee, createShare, revokeShare, reuseReferee, retryReferee, archiveShare } from "@/app/actions";
import { isStale } from "@/lib/reminders";
import { shouldAutoArchive } from "@/lib/archive";
import { groupActivities } from "@/lib/activity";
import { archivedIdsFromEvents, legacyArchivedShareIds, userNote } from "@/lib/share-archive";
export const dynamic = "force-dynamic";

function Stat({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (<div className="min-w-0 rounded-xl bg-tint p-3 dark:bg-[#12333F]">
    <p className="text-xs font-medium text-muted">{label}</p>
    <p className="mt-0.5 break-words font-head text-lg font-bold">{value}</p>
    {detail && <p className="break-words text-xs text-muted">{detail}</p>}</div>);
}
function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (<div className="flex flex-wrap justify-between gap-x-3 gap-y-0.5 py-1 text-sm">
    <span className="text-muted">{k}</span><span className="min-w-0 break-words text-right font-medium">{v}</span></div>);
}

export default async function PacketPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ share?: string; shareId?: string; shareWarn?: string; recipientName?: string; days?: string; showBackup?: string }> }) {
  const user = await currentUser(); if (!user) redirect("/login");
  const { id } = await params; const sp = await searchParams; const { share, shareId } = sp;
  const packet = await db.packet.findFirst({ where: { id, ownerId: user.id },
    include: { referees: { include: { response: true, bookings: true, consents: true, emailEvents: true }, orderBy: { createdAt: "asc" } },
      shareLinks: { orderBy: { createdAt: "desc" } }, activities: { orderBy: { createdAt: "desc" }, take: 30 },
      employerRequest: true } });
  if (!packet) notFound();
  for (const r of packet.referees) if (shouldAutoArchive(r)) {
    await db.referee.update({ where: { id: r.id }, data: { status: "archived" } });
    r.status = "archived";
    await db.activity.create({ data: { packetId: packet.id,
      message: `${r.name} auto-archived after 14 days with no response — consider activating your backup` } });
  }
  const now = new Date();
  const ready = readyCount(packet.referees);
  const pct = readinessPercent(ready, packet.requiredCount);
  const activeShares = packet.shareLinks.filter((x) => shareStatus(x, now) === "Active");
  const checklist = readinessChecklist(packet.referees, packet.requiredCount, activeShares.length > 0);
  const backups = packet.referees.filter((r) => r.slot === "backup");
  const consented = packet.referees.filter((r) => ["consented", "completed"].includes(r.status)).length;
  const calls = packet.referees.flatMap((r) => r.bookings).filter((b) => b.status === "booked");
  const totalViews = packet.shareLinks.reduce((n, x) => n + x.viewCount, 0);
  const next = nextBestAction(packet.referees, packet.requiredCount, packet.deadline, activeShares.length > 0, now);
  const archiveEvents = await db.emailEvent.findMany({
    where: { template: { in: ["share_archived", "share_restored"] } },
    select: { template: true, detail: true, createdAt: true } });
  const archivedIds = [...new Set([...archivedIdsFromEvents(archiveEvents),
    ...legacyArchivedShareIds(packet.note)])];
  const bench = await db.referee.findMany({ where: { packet: { ownerId: user.id },
      packetId: { not: packet.id }, status: "completed" },
    include: { response: true, packet: true }, orderBy: { updatedAt: "desc" }, take: 10 });
  const er = packet.employerRequest;
  return (<Shell nav={<AppNav />}>
    <p className="text-sm font-medium text-teal">{KIND_LABEL[packet.kind] ?? packet.kind} · {packet.employerName}</p>
    <div className="flex flex-wrap items-end justify-between gap-3">
      <h1 className="min-w-0 break-words text-3xl font-bold">{packet.roleTitle}</h1>
      <p className="font-head text-2xl font-bold text-teal">{pct}% <span className="text-sm font-medium text-muted">ready</span></p>
    </div>
    <p className="mt-1 text-muted">{ready} of {packet.requiredCount} primaries completed · {deadlineLabel(packet.deadline, now)}</p>
    <div className="mt-3 h-2.5 max-w-xl rounded-full bg-tint" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Packet readiness">
      <div className="h-2.5 rounded-full bg-teal" style={{ width: `${pct}%` }} /></div>

    <section className="card mt-5 border-l-4 border-teal" aria-label="Next best action">
      <p className="text-xs font-semibold uppercase tracking-wide text-teal">Next best action</p>
      <h2 className="mt-1 text-lg font-bold">{next.title}</h2>
      <p className="mt-1 text-sm text-muted">{next.detail}</p>
    </section>

    <section className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6" aria-label="Packet summary">
      <Stat label="Primaries ready" value={`${ready}/${packet.requiredCount}`} />
      <Stat label="Backups" value={String(backups.length)} detail={backups.length ? backups.map((b) => b.status).join(", ") : "none yet"} />
      <Stat label="Consented" value={String(consented)} detail={`of ${packet.referees.length} references`} />
      <Stat label="Calls booked" value={String(calls.length)} detail={calls[0] ? fmtDateTime(calls[0].startsAt) : "none upcoming"} />
      <Stat label="Active shares" value={String(activeShares.length)} detail={`${totalViews} total views`} />
      <Stat label="Deadline" value={packet.deadline ? packet.deadline.toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "—"} detail={deadlineLabel(packet.deadline, now)} />
    </section>

    {sp.shareWarn && <section className="card mt-6" role="alert">
      <h2 className="font-bold">An active link already exists for {sp.shareWarn}</h2>
      <p className="mt-1 text-sm text-muted">Replace it (old link stops working) or create another active link for the same recipient?</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {["replace", "another"].map((mode) => (
        <form key={mode} action={createShare}>
          <input type="hidden" name="packetId" value={packet.id} />
          <input type="hidden" name="recipientName" value={sp.recipientName ?? ""} />
          <input type="hidden" name="recipientEmail" value={sp.shareWarn} />
          <input type="hidden" name="days" value={sp.days ?? "14"} />
          <input type="hidden" name="mode" value={mode} />
          {sp.showBackup === "on" && <input type="hidden" name="showBackup" value="on" />}
          <button className={mode === "replace" ? "btn" : "btn-secondary"} type="submit">
            {mode === "replace" ? "Replace existing" : "Create another"}</button>
        </form>))}
      </div></section>}
    {share && (() => { const x = packet.shareLinks.find((l) => l.id === shareId) ?? packet.shareLinks[0];
      return (<section className="card mt-6" role="status">
        <h2 className="font-bold">Share link created — copy now, shown once</h2>
        <p className="mt-2 break-all"><a className="text-teal underline" href={share}>{share}</a></p>
        <div className="mt-3 flex flex-wrap gap-2"><CopyButton text={share} />
          <a className="btn-secondary" href={share} target="_blank" rel="noreferrer">Open preview</a>
          {x && shareStatus(x, now) === "Active" && <form action={revokeShare}>
            <input type="hidden" name="shareId" value={x.id} />
            <button className="btn-secondary" type="submit">Revoke</button></form>}
        </div>
        {x && <div className="mt-3">
          <Row k="Recipient" v={`${x.recipientName ?? "Employer"}${x.recipientEmail ? ` · ${x.recipientEmail}` : ""}`} />
          <Row k="Created" v={fmtDateTime(x.createdAt)} />
          <Row k="Expires" v={`${fmtDateTime(x.expiresAt)} · ${deadlineLabel(x.expiresAt, now)}`} />
          <Row k="Views" v={`${x.viewCount}${x.lastViewedAt ? ` · last ${fmtDateTime(x.lastViewedAt)}` : ""}`} />
          <Row k="Backup included" v={x.showBackup ? "yes" : "no"} />
        </div>}
        <p className="mt-3 text-sm text-muted"><strong>What&apos;s included:</strong> full reference responses for the employer
        (answers, statement as consented, contact, availability). You cannot read reference content unless the author opted public.
        Anyone with this link can open it after the viewer attestation — treat it like a password and revoke if it leaks.</p>
      </section>); })()}

    <section className="mt-8 grid gap-5 lg:grid-cols-[1.6fr_1fr]">
      <div className="min-w-0 space-y-4">
        <h2 className="text-xl font-bold">Your references <InfoTip /></h2>
        {packet.referees.map((r) => { const status = deriveQuiet(r.status, r.openedAt ?? r.inviteSentAt, now);
          const strengths = parseStrengths(r.strengths);
          const upcoming = r.bookings.filter((b) => b.status === "booked");
          const bounced = r.emailEvents.some((e) => e.status === "bounced");
          return (
          <article key={r.id} className={`card ${r.status === "completed" ? completedCardClass : ""}`}>
            <div className="flex flex-wrap items-start gap-3"><Avatar name={r.name} completed={r.status === "completed"} />
              <div className="min-w-0 flex-1">
                <p className="break-words font-bold"><Link className="inline-flex min-h-[44px] items-center text-teal-deep underline-offset-2 hover:underline dark:text-[#BFE6EF]" href={`/packets/${packet.id}/references/${r.id}`}>{r.name}</Link>
                  <span className="ml-2 text-sm font-medium capitalize text-muted">{r.slot}</span></p>
                <p className="mt-1 flex flex-wrap gap-2"><StatusPill status={status} />
                  {bounced && <span className="pill">Email bounced</span>}
                  </p>
                {r.status === "completed" && <p className="mt-1 text-sm font-semibold text-teal-deep dark:text-mint">
                  ✓ Ready for employer{r.response?.submittedAt ? ` · submitted ${relativeTime(r.response.submittedAt, now)}` : ""}
                  {r.consents.some((c) => c.granted && !c.revokedAt) ? " · consents active" : ""}</p>}
                <p className="mt-1 break-words text-sm text-muted">{[r.title, r.company].filter(Boolean).join(", ") || r.relationship || "Relationship not added yet"}</p>
                <p className="break-all text-sm text-muted">{r.email} · {isPersonalEmail(r.email) ? "personal email (labelled honestly)" : "work email"} · {r.response?.confirmedPhone || r.phone ? "phone on file" : "no phone yet"}</p>
                <div className="mt-2 grid gap-x-6 sm:grid-cols-2">
                  <Row k="Invited" v={r.inviteSentAt ? `${fmtDateTime(r.inviteSentAt)} (${relativeTime(r.inviteSentAt, now)})` : "not sent"} />
                  <Row k="Opened" v={r.openedAt ? relativeTime(r.openedAt, now) : "not yet"} />
                  <Row k="Nudges" v={r.nudgeCount ? `${r.nudgeCount} · last ${relativeTime(r.lastNudgeAt, now)}` : "none"} />
                  <Row k="Consents" v={r.consents.filter((c) => c.granted && !c.revokedAt).length ? `${r.consents.filter((c) => c.granted && !c.revokedAt).length} active` : "none yet"} />
                  {r.response?.preferredContact && <Row k="Prefers" v={`${r.response.preferredContact}${r.response.timezone ? ` · ${r.response.timezone}` : ""}`} />}
                  {r.response?.availability && <Row k="Availability" v={r.response.availability} />}
                </div>
                {strengths.length > 0 && <p className="mt-2 flex flex-wrap gap-1.5">{strengths.map((s) => <span key={s} className="pill">{s}</span>)}</p>}
                {r.status === "declined" && <p className="mt-1 text-sm text-muted">Declined — reason stays private. Activate your backup.</p>}
                {upcoming.map((b) => <p key={b.id} className="mt-1 text-sm text-muted">📅 {b.kind === "fill_together" ? "Fill-together call" : "Employer call"}: {fmtDateTime(b.startsAt)} ({b.timezone}, {b.durationMin} min)</p>)}
                {packet.kind === "self_request" && r.response?.privateFeedback && <details className="mt-2 rounded-xl bg-tint p-3 text-sm dark:bg-[#12333F]"><summary className="cursor-pointer font-semibold">Private feedback you requested (they knew you would read this)</summary><p className="mt-1 break-words">{r.response.privateFeedback}</p></details>}
              </div></div>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap [&_form]:w-full sm:[&_form]:w-auto [&_button]:w-full sm:[&_button]:w-auto">
              <Link className="btn-secondary !py-2" href={`/packets/${packet.id}/references/${r.id}`}>View details</Link>
              {r.status === "archived" && <form action={retryReferee}><input type="hidden" name="refereeId" value={r.id} />
                <button className="btn-secondary !py-2" type="submit">Try again — fresh invite</button></form>}
              {r.status !== "completed" && r.status !== "declined" && r.status !== "archived" && <NudgeButton refereeId={r.id} lastNudgeAt={r.lastNudgeAt?.toISOString() ?? null} nudgeCount={r.nudgeCount} backupRefereeId={backups[0]?.id ?? null} />}
              {r.slot === "backup" && <form action={activateBackup}><input type="hidden" name="refereeId" value={r.id} /><button className="btn !py-2" type="submit">Activate as primary</button></form>}
              <form action={archiveReferee}><input type="hidden" name="refereeId" value={r.id} /><button className="btn-secondary !py-2" type="submit">{r.slot === "archived" ? "Restore to bench" : "Archive"}</button></form>
            </div>
          </article>); })}
        {packet.referees.length === 0 && <p className="card text-muted">No references yet. Add two primaries and a backup below.</p>}

        {bench.length > 0 && <section className="card space-y-3"><h2 className="text-xl font-bold">Reuse from your bench <InfoTip label="About bench reuse" text="Completed references from other packets. We email them to re-confirm consent for this employer — nothing is re-shared until they do." /></h2>
          <p className="text-sm text-muted">We email them to re-confirm consent for {packet.employerName} — nothing is re-shared until they do.</p>
          {bench.map((b) => <form key={b.id} action={reuseReferee} className="flex flex-wrap items-center gap-2 text-sm">
            <input type="hidden" name="packetId" value={packet.id} />
            <input type="hidden" name="sourceRefereeId" value={b.id} />
            <span className="font-semibold">{b.name}</span>
            <span className="text-muted">{b.packet.employerName}{isStale(b.response?.submittedAt, now) ? " · stale (>90 days) — refresh requested" : ""}</span>
            <select name="slot" className="input !w-auto" aria-label="Slot"><option value="primary">Primary</option><option value="backup">Backup</option></select>
            <button className="btn-secondary" type="submit">Reuse + re-confirm</button>
          </form>)}
        </section>}
        <form action={addReferee} className="card space-y-4">
          <h2 className="text-xl font-bold">Add a reference <InfoTip /></h2>
          <p className="text-sm text-muted">The people who&apos;ll vouch for your work — usually a former manager, client, or senior teammate. We ask their permission first.</p>
          <input type="hidden" name="packetId" value={packet.id} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="name">Full name</label><input id="name" name="name" required className="input" placeholder="e.g. Jordan Ellis" autoComplete="name" /></div>
            <div><label className="label" htmlFor="email">Email</label><input id="email" name="email" type="email" required className="input" placeholder="name@company.com" autoComplete="email" inputMode="email" /></div>
            <div><label className="label" htmlFor="title">Title</label><input id="title" name="title" className="input" placeholder="e.g. Engineering Manager" autoComplete="organization-title" /></div>
            <div><label className="label" htmlFor="company">Company</label><input id="company" name="company" className="input" placeholder="e.g. Northwind Health" autoComplete="organization" /></div>
            <div><label className="label" htmlFor="relationship">Relationship</label><input id="relationship" name="relationship" className="input" placeholder="e.g. Direct manager, 2022–2024" /></div>
            <div><label className="label" htmlFor="slot">Slot</label><select id="slot" name="slot" className="input"><option value="primary">Primary</option><option value="backup">Backup</option></select></div>
          </div>
          <div><label className="label" htmlFor="personalNote">Personal note (optional)</label>
          <textarea id="personalNote" name="personalNote" rows={3} className="input" placeholder={`Hi — I'm a finalist for ${packet.roleTitle} at ${packet.employerName}. Would you be willing to be a reference? About 5 minutes, no account, nothing shared without your permission.`} /></div>
          <button className="btn w-full sm:w-auto" type="submit">Add &amp; send invite</button>
        </form>
      </div>

      <aside className="min-w-0 space-y-5">
        <section className="card"><h2 className="font-bold">Packet details <InfoTip label="About packet details" text="Employer, role, deadline and counts for this packet. Deadlines are capped at 90 days; invites expire in 14 days or at the deadline." /></h2>
          <div className="mt-2">
            <Row k="Employer" v={packet.employerName} /><Row k="Role" v={packet.roleTitle} />
            <Row k="Type" v={KIND_LABEL[packet.kind] ?? packet.kind} /><Row k="Status" v={packet.status} />
            <Row k="Required" v={`${packet.requiredCount} primaries`} />
            <Row k="Deadline" v={packet.deadline ? fmtDateTime(packet.deadline) : "not set"} />
            <Row k="Created" v={fmtDateTime(packet.createdAt)} /><Row k="Updated" v={`${fmtDateTime(packet.updatedAt)} (${relativeTime(packet.updatedAt, now)})`} />
          </div>
          {userNote(packet.note) && <p className="mt-3 break-words rounded-xl bg-tint p-3 text-sm dark:bg-[#12333F]"><span className="font-semibold">Your note: </span>{userNote(packet.note)}</p>}
        </section>

        {er && (<section className="card"><h2 className="font-bold">Employer request <InfoTip label="About the employer request" text="Who asked for these references and what they need. You consented first; they see status, not private content." /></h2>
          <div className="mt-2">
            <Row k="From" v={`${er.employerName} · ${er.employerEmail}`} /><Row k="Candidate" v={`${er.candidateName} · ${er.candidateEmail}`} />
            <Row k="Status" v={er.status.replaceAll("_", " ")} /><Row k="Required" v={String(er.requiredCount)} />
            <Row k="Deadline" v={er.deadline ? fmtDateTime(er.deadline) : "not set"} />
            <Row k="You consented" v={er.candidateConsentedAt ? fmtDateTime(er.candidateConsentedAt) : "not yet"} />
            <Row k="Requested" v={fmtDateTime(er.createdAt)} />
          </div>
          {userNote(er.note) && <p className="mt-3 break-words text-sm text-muted">{userNote(er.note)}</p>}
        </section>)}

        <section className="card"><h2 className="font-bold">Readiness checklist <InfoTip label="About readiness" text="What is done and what is missing before this packet is ready to share with the employer." /></h2>
          <ul className="mt-3 space-y-2 text-sm">{checklist.map((c) => (
            <li key={c.label} className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <span>{c.done ? "✓" : "○"} {c.label}</span>
              {c.done ? <span className="pill">Done</span> : <span className="text-muted">{c.detail}</span>}</li>))}</ul></section>

        <form action={createShare} className="card space-y-3">
          <h2 className="font-bold">Share with employer <InfoTip label="About sharing" text="Creates an expiring link for the named recipient. They attest who they are, views are logged, and you can revoke anytime." /></h2>
          <input type="hidden" name="packetId" value={packet.id} />
          <div><label className="label" htmlFor="recipientName">Recipient name</label><input id="recipientName" name="recipientName" className="input" placeholder="e.g. Samira Patel" autoComplete="name" /></div>
          <div><label className="label" htmlFor="recipientEmail">Recipient email</label><input id="recipientEmail" name="recipientEmail" type="email" className="input" placeholder="name@company.com" autoComplete="email" inputMode="email" /></div>
          <div><label className="label" htmlFor="days">Link expires in</label>
          <select id="days" name="days" className="input" defaultValue="14"><option value="7">7 days</option><option value="14">14 days</option><option value="30">30 days</option></select></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="showBackup" className="h-5 w-5" /> Show backup in packet</label>
          <button className="btn w-full" type="submit" disabled={ready === 0}>Create expiring share link</button>
          {ready === 0 && <p className="text-sm text-muted">Available once at least one primary completes. Links are shown once — only a hash is stored.</p>}
        </form>

        <section className="card"><h2 className="font-bold">Share links <InfoTip label="About share links" text="Every link you created, with recipient, views and expiry. Links are shown once — regenerate to get a fresh one; regenerating revokes the old link." /></h2>
          {packet.shareLinks.length === 0 ? <p className="mt-2 text-sm text-muted">None yet. When you share, recipient, views, expiry and last-viewed show here.</p> :
          <ul className="mt-3 space-y-4 text-sm">{packet.shareLinks.filter((x) => !archivedIds.includes(x.id)).map((x) => (
            <li key={x.id} className="border-b border-tint pb-3 last:border-0 dark:border-[#12333F]">
              <p className="flex flex-wrap items-center gap-2"><span className="break-words font-semibold">{x.recipientName ?? "Employer"}</span><span className="pill">{shareStatus(x, now)}</span>
              <span className="text-muted">· created {fmtDateTime(x.createdAt)} · {x.viewCount} views · #{x.id.slice(-4)}</span>
              {shareStatus(x, now) === "Active" && x.recipientEmail &&
                packet.shareLinks.filter((y) => y.recipientEmail === x.recipientEmail && shareStatus(y, now) === "Active").length > 1 &&
                <span className="pill">Duplicate active link</span>}</p>
              <div className="mt-1">
                {x.recipientEmail && <Row k="Recipient email" v={x.recipientEmail} />}
                <Row k="Views" v={String(x.viewCount)} />
                <Row k="Last viewed" v={x.lastViewedAt ? `${fmtDateTime(x.lastViewedAt)} (${relativeTime(x.lastViewedAt, now)})` : "never"} />
                <Row k="Created" v={fmtDateTime(x.createdAt)} />
                <Row k="Expires" v={`${fmtDateTime(x.expiresAt)} · ${deadlineLabel(x.expiresAt, now)}`} />
                <Row k="Backup shown" v={x.showBackup ? "yes" : "no"} />
                {x.revokedAt && <Row k="Revoked" v={fmtDateTime(x.revokedAt)} />}
              </div>
              <p className="mt-2 text-muted">Includes full employer responses as consented; candidate cannot read content unless author opted public.
              Anyone with the link can open it after viewer attestation — revoke if it leaks.</p>
              <div className="mt-2 flex flex-wrap gap-2">
              {shareStatus(x, now) === "Active" && <form action={revokeShare}><input type="hidden" name="shareId" value={x.id} /><button className="btn-secondary !min-h-[44px] !px-4 !py-2" type="submit">Revoke</button></form>}
              <form action={createShare}>
                <input type="hidden" name="packetId" value={packet.id} />
                <input type="hidden" name="recipientName" value={x.recipientName ?? ""} />
                <input type="hidden" name="recipientEmail" value={x.recipientEmail ?? ""} />
                <input type="hidden" name="days" value="14" />
                <input type="hidden" name="replaceShareId" value={x.id} />
                {x.showBackup && <input type="hidden" name="showBackup" value="on" />}
                <button className="btn-secondary !min-h-[44px] !px-4 !py-2" type="submit">Regenerate (revokes this link)</button>
              </form>
              <form action={archiveShare}><input type="hidden" name="shareId" value={x.id} />
                <button className="btn-secondary !min-h-[44px] !px-4 !py-2" type="submit">
                  {shareStatus(x, now) === "Active" ? "Revoke + archive" : "Archive"}</button></form>
              </div>
            </li>))}</ul>}
          {packet.shareLinks.some((x) => archivedIds.includes(x.id)) && (
          <details className="mt-4"><summary className="cursor-pointer font-semibold">
            Archived links ({packet.shareLinks.filter((x) => archivedIds.includes(x.id)).length})</summary>
            <ul className="mt-2 space-y-2 text-sm">
            {packet.shareLinks.filter((x) => archivedIds.includes(x.id)).map((x) => (
              <li key={x.id} className="flex flex-wrap items-center gap-2">
                <span>{x.recipientName ?? "Employer"}{x.recipientEmail ? ` · ${x.recipientEmail}` : ""} · {shareStatus(x, now)} · {x.viewCount} views · #{x.id.slice(-4)}</span>
                <form action={archiveShare}><input type="hidden" name="shareId" value={x.id} />
                  <input type="hidden" name="archived" value="0" />
                  <button className="btn-secondary !py-1" type="submit">Restore</button></form>
              </li>))}
            </ul></details>)}
        </section>

        <section className="card"><h2 className="font-bold">Activity <InfoTip label="About activity" text="Status-only timeline: invites, nudges, consents, views. Never reference content. Duplicates are grouped." /></h2>
          {packet.activities.length === 0 ? <p className="mt-2 text-sm text-muted">Nothing yet — invites, opens, consents and shares will land here.</p> :
          <ol className="mt-3 space-y-3 text-sm">{groupActivities(packet.activities).slice(0, 5).map((a) => (
            <li key={a.id} className="flex gap-3"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-teal" aria-hidden />
              <span className="min-w-0"><span className="break-words">{a.message}{a.count > 1 ? ` ×${a.count}` : ""}</span>
              <span className="block text-xs text-muted">{fmtDateTime(a.createdAt)} · {relativeTime(a.createdAt, now)}</span></span></li>))}</ol>}
          <Link href={`/packets/${packet.id}/activity`} className="mt-3 inline-flex min-h-[44px] items-center font-semibold text-teal underline">View all activity →</Link>
        </section>
      </aside>
    </section>
  </Shell>);
}
