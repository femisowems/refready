"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import AccountMenu, { useCurrentUser } from "./AccountMenu";
import { activeAppNav, type AppNavKey } from "@/lib/app-nav";

type Activity = { id: string; message: string; createdAt: string; packetId: string; employerName: string };
type Item = [string, string, string];
type MenuDef = { key: AppNavKey; label: string; href: string; icon: React.ReactNode; columns: [string, Item[]][]; featured: [string, string, string, string] };

const ic = (d: React.ReactNode) => (<svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{d}</svg>);
const MENUS: MenuDef[] = [
  { key: "home", label: "Home", href: "/dashboard", icon: ic(<><path d="M3 11 12 4l9 7" /><path d="M5 10v10h14V10" /></>),
    columns: [["Overview", [["Dashboard", "Readiness and your packets at a glance.", "/dashboard"], ["Packets", "Every packet, its references and status.", "/dashboard#packets"]]],
              ["Stay on top", [["Activity", "Invites, responses and packet views — also on the bell.", "/dashboard#activity"], ["Settings", "Account, accessibility, privacy and your data.", "/settings"]]]],
    featured: ["Home overview", "See what needs attention first.", "Open Home", "/dashboard"] },
  { key: "ask", label: "Ask", href: "/ask", icon: ic(<><circle cx="9" cy="8" r="3.5" /><path d="M3 20c.8-3.2 3-5 6-5s5.2 1.8 6 5M18 5v6M15 8h6" /></>),
    columns: [["Start asking", [["Add a reference", "Add someone to a packet; we send the invite.", "/ask#add"], ["Ask a previous employer", "Shareable reference plus private feedback only you see.", "/self-request/new"], ["Employer asked you", "Start from their request, consent first.", "/employer/new"], ["People Ops", "Send on behalf of a new hire.", "/people-ops/new"]]],
              ["Follow up", [["Waiting on", "Everyone still to respond, with nudges.", "/ask#waiting"], ["Your packets", "Status per employer and role.", "/dashboard#packets"]]]],
    featured: ["Ask overview", "All the ways to ask, plus who you're waiting on.", "Open Ask", "/ask"] },
  { key: "share", label: "Share", href: "/share", icon: ic(<><circle cx="6" cy="12" r="3" /><circle cx="18" cy="6" r="3" /><circle cx="18" cy="18" r="3" /><path d="m8.6 10.6 6.8-3.2M8.6 13.4l6.8 3.2" /></>),
    columns: [["Share", [["Share links", "Active, expired and revoked links with views.", "/share#links"], ["Create a link", "Pick a packet and set an expiry.", "/share#create"]]],
              ["Manage", [["Packet preview", "See what employers get before you send.", "/share#preview"], ["Revoke / manage", "Turn a link off the moment you need to.", "/share#links"]]]],
    featured: ["Share overview", "Expiring, consented links — revoke anytime.", "Open Share", "/share"] },
];

function ActivityBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Activity[] | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { const h = (e: Event) => { if ((e as CustomEvent).detail !== "bell") setOpen(false); }; window.addEventListener("refready:menu-open", h); return () => window.removeEventListener("refready:menu-open", h); }, []);
  useEffect(() => { fetch("/api/activity").then((r) => r.json()).then((d) => setItems(Array.isArray(d.activities) ? d.activities : [])).catch(() => setItems([])); }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && open) { setOpen(false); btnRef.current?.focus(); } };
    const onClick = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("keydown", onKey); document.addEventListener("mousedown", onClick);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onClick); };
  }, [open]);
  const hasActivity = !!items?.length;
  return (
    <div ref={ref} className="relative">
      <button ref={btnRef} type="button" aria-expanded={open} aria-haspopup="dialog" aria-controls="rr-activity-panel" aria-label={hasActivity ? `Activity, ${items!.length} recent updates` : "Activity"} onClick={() => { if (!open) window.dispatchEvent(new CustomEvent("refready:menu-open", { detail: "bell" })); setOpen(!open); }}
        className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-tint text-teal-deep hover:bg-[#D3EAF0] focus:outline-none focus-visible:ring-2 focus-visible:ring-teal dark:bg-[#12333F] dark:text-[#E6F4F7]">
        <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M6 16v-5a6 6 0 1 1 12 0v5l1.5 3h-15L6 16Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /><path d="M10 21a2.2 2.2 0 0 0 4 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        {hasActivity && <span aria-hidden className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-mint ring-2 ring-white dark:ring-[#0B1E26]" />}
      </button>
      {open && (
        <div id="rr-activity-panel" role="dialog" aria-label="Recent activity" className="rr-menu-panel fixed inset-x-3 top-[8.5rem] z-50 max-h-[min(65dvh,32rem)] overscroll-contain sm:top-[4.75rem] overflow-y-auto rounded-2xl bg-white p-2 shadow-[0_16px_48px_rgba(8,63,79,0.22)] dark:bg-[#102A33] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[22rem]">
          <div className="flex items-center justify-between px-3 py-2"><h2 className="font-head font-bold">Recent activity</h2>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close activity" className="grid h-11 w-11 place-items-center rounded-full hover:bg-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-teal dark:hover:bg-[#12333F]"><svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /></svg></button></div>
          {items === null ? <p className="px-3 pb-4 text-sm text-muted">Loading activity…</p>
          : items.length === 0 ? <p className="px-3 pb-4 text-sm text-muted">Nothing yet — invites, responses, and packet views will show up here.</p>
          : (<ul className="divide-y divide-tint dark:divide-[#12333F]">{items.map((a) => (
              <li key={a.id}><Link href={`/packets/${a.packetId}`} onClick={() => setOpen(false)} className="block min-h-[44px] rounded-xl px-3 py-2.5 hover:bg-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-teal dark:hover:bg-[#12333F]">
                <span className="block text-sm font-semibold">{a.message}</span>
                <span className="mt-0.5 block text-xs text-muted">{a.employerName} · {new Date(a.createdAt).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</span>
              </Link></li>))}</ul>)}
        </div>)}
    </div>
  );
}

export default function AppHeader() {
  const user = useCurrentUser();
  const pathname = usePathname();
  const active = activeAppNav(pathname);
  const [openKey, setOpenKey] = useState<AppNavKey | null>(null);
  const [pinned, setPinned] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const chevronRefs = useRef<Partial<Record<AppNavKey, HTMLButtonElement | null>>>({});
  const panelRef = useRef<HTMLDivElement>(null);
  const cancelClose = useCallback(() => { if (closeTimer.current) { clearTimeout(closeTimer.current); closeTimer.current = null; } }, []);
  const openMenu = (k: AppNavKey) => { cancelClose(); window.dispatchEvent(new CustomEvent("refready:menu-open", { detail: `mega-${k}` })); setOpenKey(k); };
  const hoverOpen = (k: AppNavKey) => { if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) openMenu(k); };
  const scheduleClose = useCallback(() => { cancelClose(); if (pinned) return; closeTimer.current = setTimeout(() => setOpenKey(null), 450); }, [cancelClose, pinned]);
  const closeMenu = useCallback(() => { cancelClose(); setPinned(false); setOpenKey(null); }, [cancelClose]);
  useEffect(() => () => cancelClose(), [cancelClose]);
  useEffect(() => { closeMenu(); }, [pathname, closeMenu]);
  useEffect(() => { const h = (e: Event) => { const d = (e as CustomEvent).detail as string; if (!d.startsWith("mega-")) closeMenu(); }; window.addEventListener("refready:menu-open", h); return () => window.removeEventListener("refready:menu-open", h); }, [closeMenu]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && openKey) { const k = openKey; closeMenu(); chevronRefs.current[k]?.focus(); } };
    const onClick = (e: MouseEvent) => { if (rootRef.current && !rootRef.current.contains(e.target as Node)) closeMenu(); };
    document.addEventListener("keydown", onKey); document.addEventListener("mousedown", onClick);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onClick); };
  }, [closeMenu, openKey]);
  const openDef = MENUS.find((m) => m.key === openKey);

  return (
    <div ref={rootRef} className="relative" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) closeMenu(); }}>
      <header className="flex flex-wrap items-center gap-x-2 gap-y-1 py-4 sm:gap-x-4" data-tour="nav">
        <Link href="/dashboard" className="flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-full font-head text-xl font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-teal" aria-label="RefReady home">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-teal text-white" aria-hidden><svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M4 12.5l5 5L20 6.5" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
          <span className="hidden min-[430px]:inline">Ref<span className="text-teal">Ready</span></span>
        </Link>
        <nav className="order-3 flex w-full items-center gap-1 border-t border-tint pt-1 dark:border-[#12333F] sm:order-none sm:w-auto sm:border-0 sm:pt-0" aria-label="App">
          {MENUS.map((m) => {
            const isActive = m.key === active; const isOpen = m.key === openKey;
            return (
              <span key={m.key} className={`flex items-center rounded-full ${isActive||isOpen ? "bg-tint dark:bg-[#12333F]" : "hover:bg-tint dark:hover:bg-[#12333F]"}`} onMouseEnter={() => hoverOpen(m.key)} onMouseLeave={scheduleClose}>
                <Link href={m.href} aria-current={isActive ? (pathname === m.href ? "page" : true) : undefined}
                  className={`flex min-h-[44px] items-center gap-1.5 rounded-l-full py-2 pl-3 pr-1 font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-teal ${isActive||isOpen ? "text-teal-deep dark:text-white" : "text-muted hover:text-teal-deep dark:hover:text-white"}`}>
                  <span aria-hidden className="text-teal">{m.icon}</span>{m.label}
                </Link>
                <button ref={(el) => { chevronRefs.current[m.key] = el; }} type="button" aria-expanded={isOpen} aria-haspopup="true" aria-controls={`rr-mega-${m.key}`} aria-label={`${m.label} menu`} onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); cancelClose(); setPinned(true); openMenu(m.key); requestAnimationFrame(() => panelRef.current?.querySelector<HTMLElement>("a")?.focus()); } }}
                  onClick={() => { if (isOpen && pinned) closeMenu(); else { cancelClose(); setPinned(true); openMenu(m.key); } }}
                  className={`grid h-11 w-11 shrink-0 place-items-center rounded-r-full focus:outline-none focus-visible:ring-2 focus-visible:ring-teal ${isActive||isOpen ? "border-l border-teal/15 text-teal-deep dark:border-white/15 dark:text-white" : "border-l border-transparent text-muted"}`}>
                  <svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="none" className={`transition-transform ${isOpen ? "rotate-180" : ""}`}><path d="M5 9l7 7 7-7" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </button>
              </span>);
          })}
        </nav>
        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <ActivityBell />
          {user && <AccountMenu user={user} firstNameOnly />}
          <Link href="/packets/new" aria-label="New packet" className="btn !min-h-[40px] !px-3.5 !py-1.5 text-sm sm:!px-4"><span aria-hidden>+</span><span className="sm:hidden">New</span><span className="hidden sm:inline">New packet</span></Link>
        </div>
      </header>

      {openDef && (
        <div ref={panelRef} id={`rr-mega-${openDef.key}`} onMouseEnter={() => hoverOpen(openDef.key)} onMouseLeave={scheduleClose}
          onKeyDown={(e) => { if (!["ArrowDown","ArrowUp","Home","End"].includes(e.key)) return; const links = Array.from(panelRef.current?.querySelectorAll<HTMLElement>("a") ?? []); const i = links.indexOf(document.activeElement as HTMLElement); if (i < 0) return; e.preventDefault(); const n = e.key === "Home" ? 0 : e.key === "End" ? links.length - 1 : (i + (e.key === "ArrowDown" ? 1 : -1) + links.length) % links.length; links[n]?.focus(); }}
          className="absolute inset-x-0 top-full z-40" role="region" aria-label={`${openDef.label} menu`}>
          <div aria-hidden className="absolute inset-x-0 -top-6 h-6" />
          <div className="rr-menu-panel max-h-[min(calc(100dvh-11rem),36rem)] overflow-y-auto overscroll-contain rounded-[1.5rem] border border-tint dark:border-[#12333F] sm:max-h-[min(75dvh,36rem)] bg-white shadow-[0_16px_48px_rgba(8,63,79,0.18)] dark:bg-[#102A33]">
            <div className="flex items-center justify-between px-4 pt-2 sm:px-6"><p className="font-head text-sm font-bold text-teal-deep dark:text-white">{openDef.label}</p><button type="button" onClick={() => { const k = openDef.key; closeMenu(); chevronRefs.current[k]?.focus(); }} aria-label={`Close ${openDef.label} menu`} className="grid h-11 w-11 place-items-center rounded-full hover:bg-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-teal dark:hover:bg-[#12333F]"><svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /></svg></button></div>
            <div className="grid gap-2 px-4 pb-4 sm:grid-cols-2 sm:gap-6 sm:px-6 sm:pb-6">
              {openDef.columns.map(([title, items]) => (
                <div key={title}>
                  <h2 className="px-3 font-head text-xs font-bold uppercase tracking-wide text-teal dark:text-mint">{title}</h2>
                  <ul className="mt-1 space-y-1 sm:mt-2">{items.map(([label, desc, href]) => (
                    <li key={label}><Link href={href} onClick={closeMenu} className="flex min-h-[44px] gap-3 rounded-xl px-3 py-2.5 hover:bg-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-teal dark:hover:bg-[#12333F]">
                      <span aria-hidden className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-tint text-teal dark:bg-[#12333F]"><svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M4 12.5l5 5L20 6.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
                      <span className="min-w-0"><span className="block font-head text-sm font-bold text-ink dark:text-[#E6F4F7]">{label}</span><span className="block text-sm leading-snug text-muted dark:text-[#BFE6EF]">{desc}</span></span>
                    </Link></li>))}</ul>
                </div>))}
            </div>
            <div className="flex flex-col gap-3 bg-teal-deep px-5 py-4 text-white sm:flex-row sm:items-center sm:px-6">
              <div className="min-w-0 flex-1"><p className="font-head font-bold">{openDef.featured[0]}</p><p className="text-sm text-[#BFE6EF]">{openDef.featured[1]}</p></div>
              <Link href={openDef.featured[3]} onClick={closeMenu} className="btn w-full shrink-0 !bg-mint !text-teal-deep hover:!bg-white sm:w-auto">{openDef.featured[2]}</Link>
            </div>
          </div>
        </div>)}
    </div>
  );
}
