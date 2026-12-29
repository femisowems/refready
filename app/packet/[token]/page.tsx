import { db } from "@/lib/db";
import { findToken } from "@/lib/tokens";
import { Shell, Avatar, completedCardClass } from "@/components/ui";
import { CALL_GUIDE } from "@/lib/questions";
import { consentIsActive, privateFeedbackVisible } from "@/lib/domain";
import { parseAnswers, fmtDateTime } from "@/lib/packet-detail";
import { canEmployerReadResponse } from "@/lib/privacy";
import { viewerAllowed } from "@/lib/edit-window";
import { verificationLevel } from "@/lib/identity";
import PrintButton from "@/components/PrintButton";
export const dynamic = "force-dynamic";
export default async function PacketView({ params, searchParams }: { params: Promise<{ token: string }>;
  searchParams: Promise<{ viewerName?: string; viewerEmail?: string; attest?: string }> }) {
  const { token } = await params;
  const sp = await searchParams;
  const t = await findToken(token, "packet_share");
  if (!t || !t.shareLinkId) return (<Shell><section className="card mx-auto mt-10 max-w-lg text-center">
    <h1 className="text-2xl font-bold">This packet link isn&apos;t valid</h1><p className="mt-2 text-muted">Ask the candidate for a new link.</p></section></Shell>);
  const share = await db.shareLink.findUnique({ where: { id: t.shareLinkId },
    include: { packet: { include: { owner: true, referees: { include: { response: true, consents: true } } } } } });
  if (!share || t.expired || share.revokedAt || share.expiresAt < new Date()) return (<Shell>
    <section className="card mx-auto mt-10 max-w-lg text-center"><h1 className="text-2xl font-bold">This packet link has expired or been revoked</h1>
    <p className="mt-2 text-muted">Contact the candidate for a new link.</p></section></Shell>);
  if (!viewerAllowed(share.recipientEmail, sp.viewerEmail, sp.attest === "1")) return (<Shell>
    <section className="card mx-auto mt-10 max-w-lg"><h1 className="text-2xl font-bold">Who is viewing this packet?</h1>
    <p className="mt-2 text-sm text-muted">Reference packets are shared with a named recipient{share.recipientName ? ` (${share.recipientName})` : ""}.
    Confirm who you are — your name is logged for the candidate. Forwarded links still work for the named recipient;
    this gate is an attestation, not identity verification.</p>
    <form method="get" className="mt-4 space-y-3">
      <div><label className="label" htmlFor="viewerName">Your name</label>
      <input id="viewerName" name="viewerName" required className="input" autoComplete="name" placeholder="e.g. Samira Patel" /></div>
      <div><label className="label" htmlFor="viewerEmail">Your work email</label>
      <input id="viewerEmail" name="viewerEmail" type="email" required className="input" autoComplete="email" inputMode="email" placeholder="you@company.com" /></div>
      <label className="flex items-start gap-3 text-sm"><input type="checkbox" name="attest" value="1" required className="mt-0.5 h-5 w-5" />
      <span>I am the intended recipient (or authorised by them) and will keep this packet confidential.</span></label>
      <button className="btn w-full" type="submit">View packet</button>
    </form></section></Shell>);
  await db.shareLink.update({ where: { id: share.id }, data: { viewCount: { increment: 1 }, lastViewedAt: new Date() } });
  await db.activity.create({ data: { packetId: share.packetId,
    message: `Employer packet viewed by ${sp.viewerName ?? "recipient"} (${sp.viewerEmail})` } });
  const packet = share.packet;
  const shown = packet.referees.filter((r) => r.slot === "primary" || (share.showBackup && r.slot === "backup"));
  return (<Shell><section className="mx-auto mt-6 max-w-3xl">
    <p className="pill">Link expires {share.expiresAt.toLocaleDateString("en-CA", { timeZone: "America/Toronto" })} · viewed by {sp.viewerName} · confidential</p>
    <h1 className="mt-3 break-words text-[1.75rem] font-bold leading-tight sm:text-3xl">Reference packet — {packet.owner.name ?? packet.owner.email}</h1>
    <p className="mt-1 text-muted">{packet.roleTitle} · prepared for {packet.employerName}</p>
    <div className="card mt-6 !bg-tint dark:!bg-[#12333F]"><h2 className="font-bold">What this is — and is not</h2>
      <p className="mt-1 text-sm text-muted">Contact details, consent, and availability confirmed by each reference through RefReady. Not a background check and not an endorsement by RefReady. Please run your own reference process. Labels below say exactly what was confirmed.</p></div>
    <div className="mt-6 space-y-5">{shown.map((r) => {
      const resp = r.response;
      const activeConsents = r.consents.filter((c) => consentIsActive(c));
      const answers = (() => { try { return JSON.parse(resp?.answers ?? "{}"); } catch { return {}; } })();
      const strengths = Array.isArray(answers.strengths) ? answers.strengths : [];
      return (<article key={r.id} className={`card ${r.status === "completed" ? completedCardClass : ""}`}>
        <div className="flex min-w-0 gap-3"><Avatar name={r.name} completed={r.status === "completed"} /><div className="min-w-0">
          <h2 className="text-xl font-bold">{resp?.confirmedName ?? r.name}</h2>
          <p className="text-sm text-muted">{[resp?.confirmedTitle ?? r.title, resp?.confirmedCompany ?? r.company].filter(Boolean).join(", ")}{r.relationship ? ` · ${r.relationship}` : ""}</p></div></div>
        <div className="mt-4 flex flex-wrap gap-2">
          <span className={`pill ${r.status === "completed" ? "!bg-teal font-bold !text-white" : ""}`}>{r.status === "completed" ? "✓ Completed · ready" : "In progress"}</span>
          {resp?.submittedAt && resp.updatedAt && +resp.updatedAt > +resp.submittedAt + 60000 && <span className="pill">Updated {resp.updatedAt.toLocaleDateString("en-CA", { timeZone: "America/Toronto" })}</span>}
          <span className="pill">{verificationLevel(resp?.confirmedEmail ?? r.email, resp?.confirmedCompany ?? r.company)}</span>
          <span className="pill">{resp?.confirmedPhone || r.phone ? "Phone confirmed" : "No phone yet"}</span>
          <span className="pill">{activeConsents.length ? "Consent on record" : "Consent pending"}</span>
        </div>
        <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          <div className="min-w-0"><dt className="font-semibold">Email</dt><dd className="break-all">{resp?.confirmedEmail ?? r.email}</dd></div>
          <div><dt className="font-semibold">Phone</dt><dd>{resp?.confirmedPhone ?? r.phone ?? "Not provided"}</dd></div>
          <div><dt className="font-semibold">Preferred contact</dt><dd>{resp?.preferredContact ?? "—"}</dd></div>
          {typeof answers.linkedinUrl === "string" && answers.linkedinUrl && <div className="min-w-0"><dt className="font-semibold">Profile</dt><dd className="break-all"><a className="text-teal underline" href={answers.linkedinUrl} target="_blank" rel="noreferrer">{answers.linkedinUrl}</a></dd></div>}
          <div><dt className="font-semibold">Availability</dt><dd>{resp?.availability ?? "—"}{resp?.timezone ? ` (${resp.timezone})` : ""}</dd></div>
        </dl>
        {activeConsents.length > 0 && <p className="mt-3 text-sm text-muted">Consented to be contacted by {packet.employerName} about {packet.roleTitle}. Consent recorded {activeConsents[0].grantedAt.toLocaleDateString("en-CA", { timeZone: "America/Toronto" })}.</p>}
        {strengths.length > 0 && <p className="mt-3 flex flex-wrap gap-2">{strengths.map((x: string) => <span key={x} className="pill">{x}</span>)}</p>}
        {resp?.wouldWorkAgain && <p className="mt-3 text-sm"><strong>Would work with them again:</strong> {resp.wouldWorkAgain}</p>}
        {resp?.shareStatement && resp.writtenStatement && <blockquote className="mt-3 rounded-xl bg-tint p-4 dark:bg-[#12333F]">“{resp.writtenStatement}”</blockquote>}
        {resp && privateFeedbackVisible(resp) && resp.privateFeedback && <blockquote className="mt-3 rounded-xl bg-tint p-4 dark:bg-[#12333F]">{resp.privateFeedback}</blockquote>}
        {resp?.submittedAt && (canEmployerReadResponse(r.consents) ? (
          <section className="mt-5 border-t border-tint pt-4 dark:border-[#12333F]" aria-label={`Full response from ${r.name}`}>
            <h3 className="font-bold">Full response from {resp.confirmedName ?? r.name}</h3>
            <p className="mt-1 text-sm text-muted">{resp.style === "written" ? "Short & written" : "Quick taps"} · submitted {fmtDateTime(resp.submittedAt)}
              {resp.updatedAt && +resp.updatedAt > +resp.submittedAt + 60000 ? ` · updated ${fmtDateTime(resp.updatedAt)}` : ""}
              {resp.signatureName ? ` · signed ${resp.signatureName}` : ""}</p>
            <dl className="mt-3 space-y-3">{parseAnswers(resp.style, resp.answers).map((a, i) => (
              <div key={i}><dt className="text-sm font-semibold">{a.question}</dt>
              <dd className="break-words text-sm text-muted">{a.answer}</dd></div>))}</dl>
            {resp.writtenStatement && !resp.shareStatement && <p className="mt-3 text-sm text-muted">Written statement withheld by the author.</p>}
          </section>) : (
          <p className="mt-4 text-sm text-muted">Full response withheld — consent to share it with {packet.employerName} is not active.</p>))}
      </article>); })}</div>
    <div className="card mt-6 flex flex-wrap gap-2 print:hidden"><PrintButton />
      <a className="btn-secondary" href={`/api/packet/${token}/export?format=json`}>Export JSON (ATS)</a>
      <a className="btn-secondary" href={`/api/packet/${token}/export?format=csv`}>Export CSV</a></div>
    <details className="card mt-6"><summary className="cursor-pointer font-bold">Suggested call guide</summary>
      <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-muted">{CALL_GUIDE.map((q) => <li key={q}>{q}</li>)}</ol>
      <p className="mt-2 text-sm text-muted">Keep questions job-related and avoid protected-ground topics.</p></details>
  </section></Shell>);
}
