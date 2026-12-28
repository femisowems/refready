import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Shell, AppNav, StatusPill, Avatar } from "@/components/ui";
import { deriveQuiet, isPersonalEmail, consentIsActive } from "@/lib/domain";
import { fmtDateTime, relativeTime, CONSENT_LABEL, parseAnswers, parseStrengths, referenceTimeline } from "@/lib/packet-detail";
import { nudgeReferee, activateBackup, archiveReferee } from "@/app/actions";
import { isPublicToCandidate, canCandidateReadPrivateFeedback } from "@/lib/privacy";
export const dynamic = "force-dynamic";

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (<div className="flex flex-wrap justify-between gap-x-3 gap-y-0.5 py-1 text-sm">
    <span className="text-muted">{k}</span><span className="min-w-0 break-words text-right font-medium">{v}</span></div>);
}
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (<section className="card"><h2 className="font-bold">{title}</h2><div className="mt-2">{children}</div></section>);
}
const dash = (v: string | null | undefined) => v?.trim() ? v : "— not added yet";

export default async function ReferencePage({ params }: { params: Promise<{ id: string; refereeId: string }> }) {
  const user = await currentUser(); if (!user) redirect("/login");
  const { id, refereeId } = await params;
  const packet = await db.packet.findFirst({ where: { id, ownerId: user.id },
    include: { activities: { orderBy: { createdAt: "desc" }, take: 30 } } });
  if (!packet) notFound();
  const r = await db.referee.findFirst({ where: { id: refereeId, packetId: id },
    include: { response: true, consents: { orderBy: { grantedAt: "asc" } },
      bookings: { orderBy: { startsAt: "asc" } }, emailEvents: { orderBy: { createdAt: "desc" } } } });
  if (!r) notFound();
  const now = new Date();
  const status = deriveQuiet(r.status, r.openedAt ?? r.inviteSentAt, now);
  const resp = r.response;
  const isPublic = isPublicToCandidate(r.consents, now);
  const answers = resp && isPublic ? parseAnswers(resp.style, resp.answers) : [];
  const strengths = parseStrengths(r.strengths);
  const timeline = referenceTimeline(r);
  const confirmed: [string, string | null, string | null][] = resp ? [
    ["Name", r.name, resp.confirmedName], ["Title", r.title, resp.confirmedTitle],
    ["Company", r.company, resp.confirmedCompany], ["Email", r.email, resp.confirmedEmail],
    ["Phone", r.phone, resp.confirmedPhone],
  ] : [];
  return (<Shell nav={<AppNav />}>
    <p className="text-sm"><Link className="inline-flex min-h-[44px] items-center font-semibold text-teal underline" href={`/packets/${packet.id}`}>← Back to {packet.employerName} packet</Link></p>
    <div className="flex flex-wrap items-start gap-3"><Avatar name={r.name} />
      <div className="min-w-0 flex-1">
        <h1 className="break-words text-3xl font-bold">{r.name}</h1>
        <p className="mt-1 flex flex-wrap gap-2"><StatusPill status={status} /><span className="pill capitalize">{r.slot}</span>
          <span className="pill">{packet.roleTitle} · {packet.employerName}</span></p>
        <p className="mt-1 break-words text-muted">{[r.title, r.company].filter(Boolean).join(", ") || "Title/company not added yet"}</p>
      </div></div>

    <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap [&_form]:w-full sm:[&_form]:w-auto [&_button]:w-full sm:[&_button]:w-auto">
      {r.status !== "completed" && r.status !== "declined" && <form action={nudgeReferee}><input type="hidden" name="refereeId" value={r.id} /><button className="btn-secondary !py-2" type="submit">Send nudge</button></form>}
      {r.slot === "backup" && <form action={activateBackup}><input type="hidden" name="refereeId" value={r.id} /><button className="btn !py-2" type="submit">Activate as primary</button></form>}
      <form action={archiveReferee}><input type="hidden" name="refereeId" value={r.id} /><button className="btn-secondary !py-2" type="submit">{r.slot === "archived" ? "Restore to bench" : "Archive"}</button></form>
    </div>

    <div className="mt-6 grid gap-5 lg:grid-cols-2">
      <div className="min-w-0 space-y-5">
        <Section title="Profile & relationship">
          <Row k="Relationship" v={dash(r.relationship)} />
          <Row k="Worked together" v={r.workedFrom || r.workedTo ? `${r.workedFrom ?? "?"} – ${r.workedTo ?? "present"}` : "— not added yet"} />
          <Row k="Title" v={dash(r.title)} /><Row k="Company" v={dash(r.company)} />
          <Row k="Slot" v={r.slot} /><Row k="Added" v={`${fmtDateTime(r.createdAt)} (${relativeTime(r.createdAt, now)})`} />
          <Row k="Last updated" v={fmtDateTime(r.updatedAt)} />
          {strengths.length > 0 && <p className="mt-2 flex flex-wrap gap-1.5">{strengths.map((s) => <span key={s} className="pill">{s}</span>)}</p>}
          {r.personalNote && <p className="mt-3 break-words rounded-xl bg-tint p-3 text-sm dark:bg-[#12333F]"><span className="font-semibold">Your invite note: </span>{r.personalNote}</p>}
          {r.declineReason && <p className="mt-2 break-words text-sm text-muted">Decline reason: {r.declineReason}</p>}
        </Section>

        <Section title="Contact — as added vs confirmed by them">
          <Row k="Email (added)" v={r.email} />
          <Row k="Email type" v={isPersonalEmail(r.email) ? "Personal — labelled honestly in packet" : "Work email"} />
          <Row k="Phone (added)" v={dash(r.phone)} />
          {resp ? confirmed.map(([k, added, conf]) => (
            <Row key={k} k={`${k} (confirmed)`} v={conf ? <>{conf}{added && conf !== added ? <span className="block text-xs font-normal text-muted">differs from added: {added}</span> : null}</> : "— not confirmed yet"} />
          )) : <p className="text-sm text-muted">They haven&apos;t confirmed their details yet — confirmed name, title, company, email and phone will appear here.</p>}
          <Row k="Preferred contact" v={dash(resp?.preferredContact)} />
          <Row k="Timezone" v={dash(resp?.timezone)} />
          <Row k="Availability" v={dash(resp?.availability)} />
        </Section>

        <Section title="Consent receipts">
          {r.consents.length === 0 ? <p className="text-sm text-muted">No consent recorded yet. Nothing is shared with an employer without scoped consent.</p> :
          <ul className="space-y-3 text-sm">{r.consents.map((c) => (
            <li key={c.id} className="border-b border-tint pb-2 last:border-0 dark:border-[#12333F]">
              <p className="flex flex-wrap gap-2"><span className="font-semibold">{CONSENT_LABEL[c.scope] ?? c.scope}</span>
                <span className="pill">{!c.granted ? "Not granted" : c.revokedAt ? "Revoked" : consentIsActive(c, now) ? "Active" : "Expired"}</span></p>
              <Row k="Scope" v={`${c.employerName}${c.roleTitle ? ` · ${c.roleTitle}` : ""}`} />
              <Row k="Granted" v={fmtDateTime(c.grantedAt)} />
              {c.expiresAt && <Row k="Expires" v={fmtDateTime(c.expiresAt)} />}
              {c.revokedAt && <Row k="Revoked" v={fmtDateTime(c.revokedAt)} />}
            </li>))}</ul>}
        </Section>

        <Section title="Calls">
          {r.bookings.length === 0 ? <p className="text-sm text-muted">No calls booked. Fill-together and employer calls will show here with timezone and status.</p> :
          <ul className="space-y-3 text-sm">{r.bookings.map((b) => (
            <li key={b.id}><p className="font-semibold">📅 {b.kind === "fill_together" ? "Fill-together call" : "Employer call"} <span className="pill capitalize">{b.status.replaceAll("_", " ")}</span></p>
              <Row k="When" v={`${fmtDateTime(b.startsAt)} (${b.timezone})`} />
              <Row k="Duration" v={`${b.durationMin} min`} /><Row k="Booked" v={fmtDateTime(b.createdAt)} /></li>))}</ul>}
        </Section>
      </div>

      <div className="min-w-0 space-y-5">
        <Section title="Response">
          {!resp || !resp.submittedAt ? <p className="text-sm text-muted">No response submitted yet{resp ? " — a draft may be in progress" : ""}. You&apos;ll see status here; their answers stay private unless they opt to make them public.</p> : (<>
            <Row k="Style" v={resp.style === "written" ? "Short & written" : "Quick taps"} />
            <Row k="Submitted" v={`${fmtDateTime(resp.submittedAt)} (${relativeTime(resp.submittedAt, now)})`} />
            <Row k="Last updated" v={fmtDateTime(resp.updatedAt)} />
            {isPublic ? <>
            <Row k="Would work again" v={dash(resp.wouldWorkAgain)} />
            <Row k="Signed" v={dash(resp.signatureName)} />
            <p className="mt-1 text-xs text-muted">🌐 They opted to make this public — you may read it.</p></>
            : <p className="mt-2 rounded-xl bg-tint p-3 text-sm dark:bg-[#12333F]">🔒 Received — content is private. Their answers, statement and would-work-again go only to the employer packet and their own receipt, unless they tick “Public feedback/reference”.</p>}
            {answers.length > 0 && <dl className="mt-3 space-y-3">{answers.map((a, i) => (
              <div key={i}><dt className="text-sm font-semibold">{a.question}</dt>
                <dd className="break-words text-sm text-muted">{a.answer}</dd></div>))}</dl>}
            {isPublic && resp.writtenStatement && <div className="mt-4"><p className="text-sm font-semibold">Written statement</p>
              <p className="mt-1 break-words rounded-xl bg-tint p-3 text-sm dark:bg-[#12333F]">{resp.writtenStatement}</p>
              <p className="mt-1 text-xs text-muted">{resp.shareStatement ? "They agreed this can be shared in the packet." : "Not approved for sharing — kept out of the employer packet."}</p></div>}
          </>)}
          {resp?.privateFeedback && canCandidateReadPrivateFeedback(packet.kind) && <div className="mt-4 rounded-xl border-2 border-dashed border-teal p-3">
            <p className="text-sm font-bold">🔒 Private feedback you requested — they knew you would read this</p>
            <p className="mt-1 break-words text-sm">{resp.privateFeedback}</p>
            <p className="mt-1 text-xs text-muted">{resp.sharePrivateFeedback ? "They explicitly opted in to sharing this." : "Never shown to employers unless they opt in."}</p></div>}
        </Section>

        <Section title="Status timeline">
          <ol className="space-y-3 text-sm">{timeline.map((e, i) => (
            <li key={i} className="flex gap-3"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-teal" aria-hidden />
              <span className="min-w-0"><span className="break-words font-medium">{e.label}</span>
                {e.detail && <span className="block break-words text-muted">{e.detail}</span>}
                <span className="block text-xs text-muted">{fmtDateTime(e.at)} · {relativeTime(e.at, now)}</span></span></li>))}</ol>
          <div className="mt-3"><Row k="Invite sent" v={r.inviteSentAt ? fmtDateTime(r.inviteSentAt) : "not sent"} />
          <Row k="Opened" v={r.openedAt ? fmtDateTime(r.openedAt) : "not yet"} />
          <Row k="Nudges" v={r.nudgeCount ? `${r.nudgeCount} · last ${fmtDateTime(r.lastNudgeAt)}` : "none"} /></div>
        </Section>

        <Section title="Email events">
          {r.emailEvents.length === 0 ? <p className="text-sm text-muted">No email events recorded for this reference yet.</p> :
          <ul className="space-y-2 text-sm">{r.emailEvents.map((e) => (
            <li key={e.id} className="flex flex-wrap justify-between gap-x-3">
              <span className="min-w-0 break-words">{e.template} · <span className="font-semibold">{e.status}</span> via {e.provider}
                {e.detail && e.template !== "response_version" && <span className="block break-words text-xs text-muted">{e.detail}</span>}</span>
              <span className="text-xs text-muted">{fmtDateTime(e.createdAt)}</span></li>))}</ul>}
        </Section>
      </div>
    </div>
  </Shell>);
}
