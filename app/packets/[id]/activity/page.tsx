import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Shell, AppNav } from "@/components/ui";
import InfoTip from "@/components/InfoTip";
import { fmtDateTime, relativeTime } from "@/lib/packet-detail";
import { groupActivities, activityType } from "@/lib/activity";
export const dynamic = "force-dynamic";
const TYPES = ["all", "nudges", "consent", "sharing", "responses", "status", "other"];
const ICONS: Record<string, string> = { nudges: "🔔", consent: "✓", sharing: "👁", responses: "✎", status: "●", other: "•" };
const PAGE = 20;
function dayLabel(d: Date, now = new Date()): string {
  const fmt = (x: Date) => x.toLocaleDateString("en-CA", { timeZone: "America/Toronto" });
  if (fmt(d) === fmt(now)) return "Today";
  if (fmt(d) === fmt(new Date(now.getTime() - 86400000))) return "Yesterday";
  return d.toLocaleDateString("en-CA", { timeZone: "America/Toronto", month: "short", day: "numeric", year: "numeric" });
}
export default async function ActivityPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ type?: string; q?: string; page?: string }> }) {
  const user = await currentUser(); if (!user) redirect("/login");
  const { id } = await params; const sp = await searchParams;
  const packet = await db.packet.findFirst({ where: { id, ownerId: user.id },
    include: { referees: { select: { name: true } },
      shareLinks: { select: { viewCount: true } },
      activities: { orderBy: { createdAt: "desc" }, take: 500 } } });
  if (!packet) notFound();
  const type = TYPES.includes(sp.type ?? "") ? sp.type! : "all";
  const q = (sp.q ?? "").toLowerCase();
  const grouped = groupActivities(packet.activities);
  const filtered = grouped
    .filter((a) => type === "all" || activityType(a.message) === type)
    .filter((a) => !q || a.message.toLowerCase().includes(q));
  const page = Math.max(1, Number(sp.page ?? 1) || 1);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const rows = filtered.slice((page - 1) * PAGE, page * PAGE);
  const views = packet.shareLinks.reduce((n, x) => n + x.viewCount, 0);
  const qs = (over: Record<string, string>) =>
    `/packets/${id}/activity?${new URLSearchParams({ type, q: sp.q ?? "", page: "1", ...over })}`;
  let lastDay = "";
  return (<Shell nav={<AppNav />}><section className="mx-auto mt-6 max-w-3xl">
    <Link href={`/packets/${id}`} className="inline-flex min-h-[44px] items-center font-semibold text-teal underline">← Packet</Link>
    <h1 className="mt-2 text-3xl font-bold">Activity — {packet.employerName} <InfoTip label="About activity" text="Status-only timeline in Toronto time: invites, nudges, consents, views. Never reference content. Duplicates are grouped." /></h1>
    <div className="mt-4 grid grid-cols-3 gap-2 text-center">
      {[["Events", String(packet.activities.length)],
        ["Last activity", packet.activities[0] ? relativeTime(packet.activities[0].createdAt) : "—"],
        ["Packet views", String(views)]].map(([k, v]) => (
        <div key={k} className="rounded-xl bg-tint p-3 dark:bg-[#12333F]">
          <p className="text-xs text-muted">{k}</p><p className="font-head text-lg font-bold">{v}</p></div>))}
    </div>
    <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Filter by type">
      {TYPES.map((t) => <Link key={t} href={qs({ type: t })}
        aria-current={type === t ? "true" : undefined}
        className={`inline-flex min-h-[44px] items-center rounded-full px-4 py-2 text-sm font-semibold ${type === t ? "bg-teal text-white" : "bg-tint text-teal-deep dark:bg-[#12333F] dark:text-white"}`}>
        {t === "all" ? "All" : t}</Link>)}
    </div>
    <form method="get" className="mt-3 flex flex-col gap-2 sm:flex-row">
      <input type="hidden" name="type" value={type} />
      <input name="q" defaultValue={sp.q ?? ""} className="input" type="search"
        placeholder="Search activity or reference name…" aria-label="Search activity" />
      <button className="btn" type="submit">Search</button>
      {(type !== "all" || sp.q) && <Link className="btn-secondary" href={`/packets/${id}/activity`}>Clear filters</Link>}
      <a className="btn-secondary" href={`/api/packets/${id}/activity/export`}>Export CSV</a>
    </form>
    <section className="card mt-5">
      {rows.length === 0
        ? <div className="text-center"><p className="font-bold">No activity matches</p>
            <p className="mt-1 text-sm text-muted">Try a different filter or search.</p>
            <Link className="btn-secondary mt-3 inline-flex" href={`/packets/${id}/activity`}>Clear filters</Link></div>
        : <ol className="space-y-3 text-sm">{rows.map((a) => {
            const day = dayLabel(a.createdAt);
            const showDay = day !== lastDay; lastDay = day;
            const t = activityType(a.message);
            return (<li key={a.id}>
              {showDay && <h2 className="mb-2 mt-4 text-xs font-bold uppercase tracking-wide text-muted first:mt-0">{day}</h2>}
              <div className="flex gap-3">
                <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-tint text-sm dark:bg-[#12333F]">{ICONS[t]}</span>
                <span className="min-w-0"><span className="break-words">{a.message}{a.count > 1 ? ` ×${a.count}` : ""}</span>
                <span className="block text-xs text-muted">{fmtDateTime(a.createdAt)} · {relativeTime(a.createdAt)}</span></span>
              </div></li>); })}</ol>}
    </section>
    <nav className="mt-4 flex items-center justify-between gap-2" aria-label="Activity pages">
      {page > 1 ? <Link className="btn-secondary" href={qs({ page: String(page - 1) })}>← Previous</Link> : <span />}
      <span className="text-sm text-muted">Page {page} of {pages}</span>
      {page < pages ? <Link className="btn-secondary" href={qs({ page: String(page + 1) })}>Next →</Link> : <span />}
    </nav>
  </section></Shell>);
}
