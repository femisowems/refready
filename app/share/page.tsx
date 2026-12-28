import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import InfoTip from "@/components/InfoTip";
import { Shell, AppNav } from "@/components/ui";
import { readyCount } from "@/lib/domain";
import { revokeShare, archiveShare } from "@/app/actions";
import { archivedIdsFromEvents, legacyArchivedShareIds } from "@/lib/share-archive";
export const dynamic = "force-dynamic";

export default async function SharePage() {
  const user = await currentUser(); if (!user) redirect("/login");
  const packets = await db.packet.findMany({ where: { ownerId: user.id }, orderBy: { updatedAt: "desc" },
    include: { referees: true, shareLinks: { orderBy: { createdAt: "desc" } } } });
  const archiveEvents = await db.emailEvent.findMany({
    where: { template: { in: ["share_archived", "share_restored"] } },
    select: { template: true, detail: true, createdAt: true } });
  const archivedIds = archivedIdsFromEvents(archiveEvents);
  const allLinks = packets.flatMap((p) => p.shareLinks.map((x) => ({ x, p })));
  const isArchived = (x: { id: string }, p: { note: string | null }) =>
    archivedIds.includes(x.id) || legacyArchivedShareIds(p.note).includes(x.id);
  const links = allLinks.filter(({ x, p }) => !isArchived(x, p));
  const archivedLinks = allLinks.filter(({ x, p }) => isArchived(x, p));
  const now = new Date();
  const statusOf = (x: (typeof links)[number]["x"]) => x.revokedAt ? "Revoked" : x.expiresAt <= now ? "Expired" : "Active";
  return (<Shell nav={<AppNav />}>
    <h1 className="text-3xl font-bold">Share <InfoTip label="About sharing" text="Expiring, revocable links for employers. The link is shown once; only a hash is stored." /></h1>
    <p className="mt-1 max-w-xl text-muted">Consented, expiring packet links. Revoke any link the moment you need to.</p>

    <section id="create" className="card mt-6 scroll-mt-24">
      <h2 className="text-xl font-bold">Create a link <InfoTip label="About creating a link" text="Pick a ready packet and expiry. Name the recipient so the viewer gate can match them." /></h2>
      {packets.length === 0 ? (<>
        <p className="mt-1 text-sm text-muted">Create a packet and collect references first — then share it with an expiring link.</p>
        <Link href="/packets/new" className="btn mt-4 w-full sm:w-auto">Create a packet</Link></>)
      : (<>
        <p className="mt-1 text-sm text-muted">Open a packet to create a 7, 14 or 30-day link. The link itself is shown once, to copy then — for safety we only store a hashed version.</p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">{packets.map((p) => (
          <li key={p.id}><Link href={`/packets/${p.id}`} className="flex min-h-[44px] flex-col rounded-xl bg-tint/60 px-4 py-3 hover:bg-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-teal dark:bg-[#0B2A35]">
            <span className="font-head font-bold">{p.employerName} packet</span>
            <span className="text-sm text-muted">{p.roleTitle} · {readyCount(p.referees)} of {p.requiredCount} ready →</span>
          </Link></li>))}</ul></>)}
    </section>

    <section id="preview" className="card mt-6 scroll-mt-24">
      <h2 className="text-xl font-bold">Packet preview <InfoTip label="About the preview" text="What the employer will see. You cannot read reference content unless the author opted public." /></h2>
      <p className="mt-1 text-sm text-muted">Employers see honest status, consent scope and a call guide — never private feedback unless a reference opts in. See the example on your dashboard.</p>
      <Link href="/dashboard" className="btn-secondary mt-4 w-full sm:w-auto">See what employers get</Link>
    </section>

    <section id="links" className="mt-8 scroll-mt-24" aria-labelledby="links-heading">
      <h2 id="links-heading" className="text-xl font-bold">Share links <InfoTip label="About share links" text="Active, expired and revoked links with views. Regenerating revokes the old link by default." /></h2>
      {links.length === 0
        ? <p className="card mt-3 text-muted">No share links yet. Create one from a packet above.</p>
        : <ul className="mt-3 space-y-3">{links.map(({ x, p }) => { const st = statusOf(x); return (
          <li key={x.id} className="card flex flex-wrap items-center gap-3 !p-4">
            <div className="min-w-0 flex-1">
              <p className="font-bold">{p.employerName} packet <span className="pill ml-1">{st}</span></p>
              <p className="break-all text-sm text-muted">{p.roleTitle}{x.recipientName ? ` · for ${x.recipientName}` : ""}{x.recipientEmail ? ` (${x.recipientEmail})` : ""}</p>
              <p className="text-sm text-muted">{st === "Revoked" ? `Revoked ${x.revokedAt!.toLocaleDateString("en-CA", { timeZone: "America/Toronto" })}` : `${st === "Expired" ? "Expired" : "Expires"} ${x.expiresAt.toLocaleDateString("en-CA", { timeZone: "America/Toronto" })}`} · {x.viewCount} view{x.viewCount === 1 ? "" : "s"}{x.lastViewedAt ? ` · last viewed ${x.lastViewedAt.toLocaleDateString("en-CA", { timeZone: "America/Toronto" })}` : ""}</p>
              {st === "Active" && <p className="text-sm text-muted">Need the link again? Create a fresh one in the packet — links are shown once, to copy at creation.</p>}
            </div>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              <Link href={`/packets/${p.id}`} className="btn-secondary w-full !py-2 sm:w-auto">Open packet</Link>
              {st === "Active" && <form action={revokeShare}><input type="hidden" name="shareId" value={x.id} /><button type="submit" className="btn-secondary w-full !py-2 !text-red-600 sm:w-auto">Revoke</button></form>}
              <form action={archiveShare}><input type="hidden" name="shareId" value={x.id} />
                <button type="submit" className="btn-secondary w-full !py-2 sm:w-auto">{st === "Active" ? "Revoke + archive" : "Archive"}</button></form>
            </div>
          </li>); })}</ul>}
      {archivedLinks.length > 0 && <details className="card mt-4">
        <summary className="cursor-pointer font-semibold">Archived links ({archivedLinks.length})</summary>
        <ul className="mt-3 space-y-2 text-sm">{archivedLinks.map(({ x, p }) => (
          <li key={x.id} className="flex flex-wrap items-center gap-2">
            <span>{p.employerName} packet{x.recipientEmail ? ` · ${x.recipientEmail}` : ""} · {statusOf(x)} · {x.viewCount} views</span>
            <form action={archiveShare}><input type="hidden" name="shareId" value={x.id} />
              <input type="hidden" name="archived" value="0" />
              <button className="btn-secondary !py-1" type="submit">Restore</button></form>
          </li>))}</ul></details>}
    </section>
  </Shell>);
}
