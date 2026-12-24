import Link from "next/link";
import { STATUS_LABEL } from "@/lib/domain";

export function Logo() {
  return (<Link href="/" className="flex items-center gap-2 font-head text-xl font-bold" aria-label="RefReady home">
    <span className="grid h-9 w-9 place-items-center rounded-[10px] bg-teal text-white" aria-hidden>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M4 12.5l5 5L20 6.5" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
    </span><span>Ref<span className="text-teal">Ready</span></span></Link>);
}
export function StatusPill({ status }: { status: string }) {
  const dot = status === "completed" ? "bg-mint" : status === "bounced" || status === "declined" ? "bg-red-500" : "bg-[#9DB8C0]";
  return <span className="pill"><span className={`h-2 w-2 rounded-full ${dot}`} aria-hidden />{STATUS_LABEL[status] ?? status}</span>;
}
export function Avatar({ name }: { name: string }) {
  const initials = name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-teal font-head text-sm font-bold text-white" aria-hidden>{initials}</span>;
}
export function Shell({ children, nav }: { children: React.ReactNode; nav?: React.ReactNode }) {
  return (<div className="mx-auto min-h-screen w-full max-w-6xl px-4 sm:px-6">
    <header className="flex flex-wrap items-center justify-between gap-3 py-5"><Logo />{nav}</header>
    <main className="pb-20">{children}</main>
    <footer className="border-t border-tint py-8 text-sm text-muted dark:border-[#12333F]">
      RefReady — free while in beta. Not a background check. Consent-first, expiring links, no referee accounts. Built by StarterDev. <Link className="font-semibold text-teal underline" href="/privacy">Privacy</Link> · <Link className="font-semibold text-teal underline" href="/terms">Terms</Link>
    </footer></div>);
}
export function AppNav() {
  return (<nav className="flex flex-wrap items-center gap-2 text-sm font-semibold" aria-label="App">
    <Link className="btn-secondary !px-4 !py-2" href="/dashboard">Dashboard</Link>
    <Link className="btn-secondary !px-4 !py-2" href="/packets/new">New packet</Link>
    <Link className="btn-secondary !px-4 !py-2" href="/settings">Settings</Link>
    <form action="/api/auth/logout" method="post"><button className="btn-secondary !px-4 !py-2" type="submit">Sign out</button></form>
  </nav>);
}
