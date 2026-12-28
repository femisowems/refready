import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import InfoTip from "@/components/InfoTip";
import { Shell, AppNav, StatusPill } from "@/components/ui";
import { readyCount } from "@/lib/domain";
export const dynamic = "force-dynamic";
// Recruiter/employer dashboard: requests you created (matched by your
// signed-in email) + packets shared to you. Candidate privacy preserved —
// responses are only visible through consented share links.
export default async function EmployerDashboard() {
  const user = await currentUser(); if (!user) redirect("/login?next=/employer");
  const requests = await db.employerRequest.findMany({
    where: { employerEmail: user.email },
    include: { packet: { include: { referees: { include: { response: true } },
      shareLinks: { where: { recipientEmail: user.email } } } } },
    orderBy: { createdAt: "desc" }, take: 50 });
  const shared = await db.shareLink.findMany({
    where: { recipientEmail: user.email, revokedAt: null, expiresAt: { gt: new Date() } },
    include: { packet: { include: { owner: true, referees: { include: { response: true } } } } },
    orderBy: { createdAt: "desc" }, take: 50 });
  return (<Shell nav={<AppNav />}><section className="mx-auto mt-6 max-w-3xl">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-3xl font-bold">Employer dashboard <InfoTip label="About the employer dashboard" text="Requests you created and packets shared to your email. Responses are visible only through consented share links." /></h1>
      <p className="mt-1 text-muted">Requests from {user.email} and packets shared to you.</p></div>
      <Link href="/employer/new" className="btn">New request</Link>
    </div>
    <h2 className="mt-8 text-xl font-bold">Your requests <InfoTip label="About your requests" text="Reference requests from your email, with live candidate progress. Candidates consent first." /></h2>
    {requests.length === 0
      ? <p className="card mt-3 text-muted">No requests yet under this email. Create one — the candidate consents first, then you both see live progress.</p>
      : <div className="mt-3 space-y-3">{requests.map((r) => (
        <article key={r.id} className="card">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-bold">{r.candidateName} · {r.roleTitle}</h3>
            <StatusPill status={r.status} />
            <span className="pill">{r.kind === "people_ops" ? "People Ops" : "Employer asks"}</span>
          </div>
          <p className="mt-1 text-sm text-muted">{r.employerName} · needs {r.requiredCount}
            {r.deadline ? ` · deadline ${r.deadline.toLocaleDateString("en-CA", { timeZone: "America/Toronto" })}` : ""}
            {r.packet ? ` · ${readyCount(r.packet.referees)}/${r.requiredCount} ready` : " · waiting for candidate"}</p>
          {r.packet && <ul className="mt-2 space-y-1 text-sm">{r.packet.referees.map((x) => (
            <li key={x.id} className="flex flex-wrap gap-2"><span>{x.name}</span><StatusPill status={x.status} /></li>))}</ul>}
        </article>))}</div>}
    <h2 className="mt-8 text-xl font-bold">Packets shared to you <InfoTip label="About shared packets" text="Active expiring packets addressed to you. Open the email link and attest to view consented responses." /></h2>
    {shared.length === 0
      ? <p className="card mt-3 text-muted">No active packets shared to this email yet. Share links are expiring and revocable by the candidate.</p>
      : <div className="mt-3 space-y-3">{shared.map((s) => (
        <article key={s.id} className="card">
          <h3 className="font-bold">{s.packet.owner.name ?? s.packet.owner.email} · {s.packet.roleTitle}</h3>
          <p className="mt-1 text-sm text-muted">{s.packet.employerName} · {readyCount(s.packet.referees)}/{s.packet.requiredCount} ready
            · link expires {s.expiresAt.toLocaleDateString("en-CA", { timeZone: "America/Toronto" })} · viewed {s.viewCount}×</p>
          <p className="mt-1 text-sm text-muted">Open the share link from your email to view consented responses (viewer attestation required).</p>
        </article>))}</div>}
  </section></Shell>);
}
