import Link from "next/link";
import { STATUS_LABEL } from "@/lib/domain";
import SiteHeader from "./SiteHeader";
import AppHeader from "./AppHeader";
import AppFooter from "./AppFooter";

export function Logo() {
  return (<Link href="/" className="flex min-h-[44px] w-fit items-center gap-2 font-head text-xl font-bold" aria-label="RefReady home">
    <span className="grid h-9 w-9 place-items-center rounded-[10px] bg-teal text-white" aria-hidden>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M4 12.5l5 5L20 6.5" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
    </span><span>Ref<span className="text-teal">Ready</span></span></Link>);
}
export function StatusPill({ status }: { status: string }) {
  if (status === "completed") return (
    <span className="pill !bg-teal font-bold !text-white">
      <span aria-hidden>✓</span> Completed</span>);
  const dot = status === "bounced" || status === "declined" || status === "archived" ? "bg-red-500"
    : status === "quiet" || status === "opened" ? "bg-amber-500" : "bg-[#9DB8C0]";
  return <span className="pill"><span className={`rr-pulse-dot h-2 w-2 rounded-full ${dot}`} aria-hidden />{STATUS_LABEL[status] ?? status}</span>;
}
export function Avatar({ name, completed }: { name: string; completed?: boolean }) {
  const initials = name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return (<span className="relative shrink-0">
    <span className="grid h-11 w-11 place-items-center rounded-full bg-teal font-head text-sm font-bold text-white" aria-hidden>{initials}</span>
    {completed && <span aria-label="Completed" title="Completed"
      className="absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full bg-mint text-[11px] font-black text-teal-deep ring-2 ring-white dark:ring-[#102A33]">✓</span>}
  </span>);
}
export const completedCardClass = "border-l-4 !border-l-teal !bg-[#E9FAF3] dark:!bg-[#0E2E28]";
const FOOTER_COLS: [string, [string, string][]][] = [
  ["Product", [["How it works", "/#how-it-works"], ["For candidates", "/login"], ["For employers", "/#for-employers"], ["People Ops", "/people-ops/new"], ["FAQ", "/faq"]]],
  ["Company", [["About", "/#about"], ["Contact", "/contact"]]],
  ["Legal", [["Privacy", "/privacy"], ["Terms", "/terms"]]],
];
export function FullFooter() {
  return (<footer className="mt-20 overflow-hidden rounded-t-[2rem] bg-teal-deep text-white">
    <div className="grid grid-cols-2 gap-x-6 gap-y-8 px-5 py-10 sm:px-10 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:gap-10 md:py-12">
      <div className="col-span-2 md:col-span-1">
        <Link href="/" className="flex min-h-[44px] w-fit items-center gap-2 font-head text-xl font-bold" aria-label="RefReady home">
          <span className="grid h-9 w-9 place-items-center rounded-[10px] bg-mint text-teal-deep" aria-hidden>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M4 12.5l5 5L20 6.5" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </span><span>Ref<span className="text-mint">Ready</span></span></Link>
        <p className="mt-4 max-w-xs text-[#BFE6EF]">References, ready before they ask. Consent-first, expiring links, no accounts for your references.</p>
      </div>
      {FOOTER_COLS.map(([title, links]) => (
        <nav key={title} aria-label={title}>
          <h2 className="font-head text-sm font-bold uppercase tracking-wide text-mint">{title}</h2>
          <ul className="mt-4 space-y-2.5 text-[#D9EFF5]">
            {links.map(([label, href]) => (<li key={label}><Link className="flex min-h-[44px] items-center break-words hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint" href={href}>{label}</Link></li>))}
          </ul>
        </nav>))}
    </div>
    <div className="border-t border-white/15 px-5 py-5 text-sm leading-relaxed text-[#BFE6EF] sm:px-10">© 2026 RefReady · Built by StarterDev · Free while in beta · Not a background check</div>
  </footer>);
}
export function Shell({ children, nav, footer = "slim" }: { children: React.ReactNode; nav?: React.ReactNode; footer?: "slim" | "full" }) {
  return (<div className="mx-auto flex min-h-screen w-full min-w-0 max-w-6xl flex-col px-4 sm:px-6">
    {footer === "full" ? <SiteHeader /> : nav ? nav : <header className="flex flex-wrap items-center justify-between gap-3 py-5"><Logo /></header>}
    <main className="min-w-0 flex-1 pb-4">{children}</main>
    {footer === "full" ? <FullFooter /> : nav ? <AppFooter /> : (
    <footer className="border-t border-tint py-8 text-sm text-muted dark:border-[#12333F]">
      <p className="leading-relaxed">RefReady — free while in beta. Not a background check. Consent-first, expiring links, no accounts for your references. Built by StarterDev.</p>
      <p className="mt-1 flex flex-wrap items-center gap-x-2"><Link className="inline-flex min-h-[44px] items-center font-semibold text-teal underline" href="/privacy">Privacy</Link><span aria-hidden>·</span><Link className="inline-flex min-h-[44px] items-center font-semibold text-teal underline" href="/terms">Terms</Link></p>
    </footer>)}</div>);
}
export function AppNav() {
  return <AppHeader />;
}
