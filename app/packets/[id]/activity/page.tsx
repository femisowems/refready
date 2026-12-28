import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Shell, AppNav } from "@/components/ui";
import { fmtDateTime, relativeTime } from "@/lib/packet-detail";
import { groupActivities, activityType } from "@/lib/activity";
export const dynamic = "force-dynamic";
const TYPES = ["all", "nudges", "consent", "sharing", "responses", "status", "other"];
const PAGE = 20;
export default async function ActivityPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ type?: string; q?: string; page?: string }> }) {
  const user = await currentUser(); if (!user) redirect("/login");
  const { id } = await params; const sp = await searchParams;
  const packet = await db.packet.findFirst({ where: { id, ownerId: user.id },
    include: { referees: { select: { name: true } },
      activities: { orderBy: { createdAt: "desc" }, take: 500 } } });
  if (!packet) notFound();
  const type = TYPES.includes(sp.type ?? "") ? sp.type! : "all";
  const q = (sp.q ?? "").toLowerCase();
  const filtered = groupActivities(packet.activities)
    .filter((a) => type === "all" || activityType(a.message) === type)
    .filter((a) => !q || a.message.toLowerCase().includes(q));
  const page = Math.max(1, Number(sp.page ?? 1) || 1);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const rows = filtered.slice((page - 1) * PAGE, page * PAGE);
  const qs = (over: Record<string, string>) => {
    const p = new URLSearchParams({ type, q: sp.q ?? "", page: String(page), ...over });
    return `/packets/${id}/activity?${p}`;
  };
  return (<Shell nav={<AppNav />}><section className="mx-auto mt-6 max-w-3xl">
    <Link href={`/packets/${id}`} className="font-semibold text-teal underline">← Packet</Link>
    <h1 className="mt-2 text-3xl font-bold">Activity — {packet.employerName}</h1>
    <p className="mt-1 text-muted">Full timeline. Messages carry status only, never reference content.</p>
    <form method="get" className="card mt-5 flex flex-wrap gap-2">
      <select name="type" defaultValue={type} className="input !w-auto" aria-label="Filter by type">
        {TYPES.map((t) => <option key={t} value={t}>{t === "all" ? "All types" : t}</option>)}
      </select>
      <select name="q" defaultValue={sp.q ?? ""} className="input !w-auto" aria-label="Filter by reference">
        <option value="">All references</option>
        {packet.referees.map((r) => <option key={r.name} value={r.name}>{r.name}</option>)}
      </select>
      <button className="btn" type="submit">Filter</button>
    </form>
    <section className="card mt-5">
      {rows.length === 0 ? <p className="text-muted">No activity matches.</p> :
      <ol className="space-y-3 text-sm">{rows.map((a) => (
        <li key={a.id} className="flex gap-3"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-teal" aria-hidden />
          <span className="min-w-0"><span className="break-words">{a.message}{a.count > 1 ? ` ×${a.count}` : ""}</span>
          <span className="block text-xs text-muted">{fmtDateTime(a.createdAt)} · {relativeTime(a.createdAt)}</span></span></li>))}</ol>}
    </section>
    <nav className="mt-4 flex items-center justify-between" aria-label="Activity pages">
      {page > 1 ? <Link className="btn-secondary" href={qs({ page: String(page - 1) })}>← Newer</Link> : <span />}
      <span className="text-sm text-muted">Page {page} of {pages}</span>
      {page < pages ? <Link className="btn-secondary" href={qs({ page: String(page + 1) })}>Older →</Link> : <span />}
    </nav>
  </section></Shell>);
}
