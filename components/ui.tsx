import Link from "next/link";
import { STATUS_LABEL } from "@/lib/domain";
import SiteHeader from "./SiteHeader";
import { AppAccountMenu } from "./AccountMenu";

export function Logo() {
  return (<Link href="/" className="flex items-center gap-2 font-head text-xl font-bold" aria-label="RefReady home">
    <span className="grid h-9 w-9 place-items-center rounded-[10px] bg-teal text-white" aria-hidden>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M4 12.5l5 5L20 6.5" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
    </span><span>Ref<span className="text-teal">Ready</span></span></Link>);
}
export function StatusPill({ status }: { status: string }) {
  const dot = status === "completed" ? "bg-mint" : status === "bounced" || status === "declined" ? "bg-red-500" : "bg-[#9DB8C0]";
  return <span className="pill"><span className={`rr-pulse-dot h-2 w-2 rounded-full ${dot}`} aria-hidden />{STATUS_LABEL[status] ?? status}</span>;
}
export function Avatar({ name }: { name: string }) {
  const initials = name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-teal font-head text-sm font-bold text-white" aria-hidden>{initials}</span>;
}
const FOOTER_COLS: [string, [string, string][]][] = [
  ["Product", [["How it works", "/#how-it-works"], ["For candidates", "/login"], ["For employers", "/#for-employers"], ["People Ops", "/people-ops/new"], ["FAQ", "/faq"]]],
  ["Company", [["About", "/#about"], ["Contact", "/contact"]]],
  ["Legal", [["Privacy", "/privacy"], ["Terms", "/terms"]]],
];
export function FullFooter() {
  return (<footer className="mt-20 overflow-hidden rounded-t-[2rem] bg-teal-deep text-white">
    <div className="grid gap-10 px-6 py-12 sm:px-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
      <div>
        <Link href="/" className="flex items-center gap-2 font-head text-xl font-bold" aria-label="RefReady home">
          <span className="grid h-9 w-9 place-items-center rounded-[10px] bg-mint text-teal-deep" aria-hidden>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M4 12.5l5 5L20 6.5" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </span><span>Ref<span className="text-mint">Ready</span></span></Link>
        <p className="mt-4 max-w-xs text-[#BFE6EF]">References, ready before they ask. Consent-first, expiring links, no referee accounts.</p>
      </div>
      {FOOTER_COLS.map(([title, links]) => (
        <nav key={title} aria-label={title}>
          <h2 className="font-head text-sm font-bold uppercase tracking-wide text-mint">{title}</h2>
          <ul className="mt-4 space-y-2.5 text-[#D9EFF5]">
            {links.map(([label, href]) => (<li key={label}><Link className="inline-block py-0.5 hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint" href={href}>{label}</Link></li>))}
          </ul>
        </nav>))}
    </div>
    <div className="border-t border-white/15 px-6 py-5 text-sm text-[#BFE6EF] sm:px-10">© 2026 RefReady · Built by StarterDev · Free while in beta · Not a background check</div>
  </footer>);
}
export function Shell({ children, nav, footer = "slim" }: { children: React.ReactNode; nav?: React.ReactNode; footer?: "slim" | "full" }) {
  return (<div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 sm:px-6">
    {footer === "full" ? <SiteHeader /> : <header className="flex flex-wrap items-center justify-between gap-3 py-5"><Logo />{nav}</header>}
    <main className="flex-1 pb-4">{children}</main>
    {footer === "full" ? <FullFooter /> : (
    <footer className="border-t border-tint py-8 text-sm text-muted dark:border-[#12333F]">
      RefReady — free while in beta. Not a background check. Consent-first, expiring links, no referee accounts. Built by StarterDev. <Link className="font-semibold text-teal underline" href="/privacy">Privacy</Link> · <Link className="font-semibold text-teal underline" href="/terms">Terms</Link>
    </footer>)}</div>);
}
export function AppNav({ active }: { active?: "dashboard" | "new-packet" | "settings" } = {}) {
  const item = (key: typeof active) => key && key === active
    ? "btn !px-4 !py-2"
    : "btn-secondary !px-4 !py-2";
  return (<nav className="flex flex-wrap items-center gap-2 text-sm font-semibold" aria-label="App" data-tour="nav">
    <Link className={item("dashboard")} href="/dashboard" aria-current={active === "dashboard" ? "page" : undefined}>Dashboard</Link>
    <Link className={item("new-packet")} href="/packets/new" aria-current={active === "new-packet" ? "page" : undefined}>New packet</Link>
    <Link className={item("settings")} href="/settings" aria-current={active === "settings" ? "page" : undefined}>Settings</Link>
    <AppAccountMenu />
  </nav>);
}
