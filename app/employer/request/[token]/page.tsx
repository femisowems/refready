import { db } from "@/lib/db";
import { findToken } from "@/lib/tokens";
import { Shell, StatusPill } from "@/components/ui";
import { acceptEmployerRequest } from "@/app/employer-actions";
import { readyCount } from "@/lib/domain";
export const dynamic = "force-dynamic";
export default async function EmployerRequestPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const t = await findToken(token);
  if (!t || !t.employerRequestId) return (<Shell><section className="card mx-auto mt-10 max-w-lg text-center">
    <h1 className="text-2xl font-bold">This link isn&apos;t valid</h1></section></Shell>);
  if (t.expired) return (<Shell><section className="card mx-auto mt-10 max-w-lg text-center">
    <h1 className="text-2xl font-bold">This link has expired</h1><p className="mt-2 text-muted">Ask for a fresh link.</p></section></Shell>);
  const reqRow = await db.employerRequest.findUnique({ where: { id: t.employerRequestId },
    include: { packet: { include: { referees: { include: { response: true } } } } } });
  if (!reqRow) return null;
  const isEmployer = t.purpose === "employer_progress";
  const referees = reqRow.packet?.referees ?? [];
  const ready = readyCount(referees);
  if (isEmployer) return (<Shell><section className="mx-auto mt-6 max-w-2xl">
    <p className="pill">Live status · same view the candidate sees</p>
    <h1 className="mt-3 break-words text-[1.75rem] font-bold leading-tight sm:text-3xl">{reqRow.candidateName} — {reqRow.roleTitle}</h1>
    <p className="mt-1 text-muted">{ready} of {reqRow.requiredCount} references ready for {reqRow.employerName}.</p>
    <div className="mt-4 h-2.5 rounded-full bg-tint"><div className="h-2.5 rounded-full bg-teal" style={{ width: `${Math.min(100, (ready / reqRow.requiredCount) * 100)}%` }} /></div>
    {referees.length === 0 ? <p className="card mt-6 text-muted">Waiting for the candidate to consent and add references.</p> :
    <ul className="mt-6 space-y-3">{referees.filter((r) => r.slot !== "archived").map((r) => (
      <li key={r.id} className="card flex flex-wrap items-center justify-between gap-2">
        <span><strong>{r.name}</strong> <span className="text-muted">· {r.slot}</span>
        {r.status === "bounced" && <span className="block text-sm text-red-600">Unreachable — email bounced. Candidate alerted; backup can be activated.</span>}</span>
        <StatusPill status={r.status} /></li>))}</ul>}
    {ready >= reqRow.requiredCount && (<section className="card mt-6 !bg-tint dark:!bg-[#12333F]">
      <h2 className="font-bold">Packet ready</h2>
      <p className="mt-1 text-sm text-muted">Completed, consented references:</p>
      <ul className="mt-2 space-y-1 text-sm">{referees.filter((r) => r.status === "completed").map((r) => (
        <li key={r.id} className="break-all"><strong>{r.response?.confirmedName ?? r.name}</strong> — {r.response?.confirmedEmail ?? r.email}
        {r.response?.confirmedPhone ? ` · ${r.response.confirmedPhone}` : ""}</li>))}</ul>
      <p className="mt-2 text-sm text-muted">The candidate can also send you an expiring packet link with full details and a call guide.</p></section>)}
  </section></Shell>);
  return (<Shell><section className="mx-auto mt-6 max-w-2xl">
    <p className="pill">{reqRow.employerName} asked for {reqRow.requiredCount} references</p>
    <h1 className="mt-3 break-words text-[1.75rem] font-bold leading-tight sm:text-3xl">Hi {reqRow.candidateName} — references for {reqRow.roleTitle}</h1>
    <p className="mt-2 text-muted">Share an existing bench in one tap (each reference re-confirms consent for {reqRow.employerName}), or add references now in about two minutes and RefReady sends the invites. You and {reqRow.employerName} see the same live status, including unreachable alerts.</p>
    {reqRow.note && <blockquote className="card mt-4">“{reqRow.note}”</blockquote>}
    <div className="mt-6 grid gap-3 sm:grid-cols-2">
      <form action={acceptEmployerRequest} className="card">
        <input type="hidden" name="token" value={token} /><input type="hidden" name="mode" value="bench" />
        <h2 className="font-bold">Share my bench</h2><p className="mt-1 text-sm text-muted">Copy your existing references and re-confirm their consent for this employer.</p>
        <button className="btn mt-4 w-full" type="submit">Consent &amp; share bench</button></form>
      <form action={acceptEmployerRequest} className="card">
        <input type="hidden" name="token" value={token} /><input type="hidden" name="mode" value="add" />
        <h2 className="font-bold">Add references now</h2><p className="mt-1 text-sm text-muted">Open your packet and add primaries plus a backup.</p>
        <button className="btn-secondary mt-4 w-full" type="submit">Consent &amp; add references</button></form>
    </div>
    <p className="mt-4 text-sm text-muted">By continuing you consent to {reqRow.employerName} seeing reference status and the completed, consented packet for this role.</p>
  </section></Shell>);
}
