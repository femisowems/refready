"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import AccountMenu, { useCurrentUser } from "./AccountMenu";

type Item = [string, string, string];
const COLUMNS: [string, Item[]][] = [
  ["For candidates", [
    ["Build my packet", "Bench of primaries plus a backup, ready before an offer.", "/login"],
    ["Ask a previous employer", "Shareable reference plus private feedback only you see.", "/self-request/new"],
    ["Dashboard", "Live status, nudges, and expiring share links.", "/dashboard"],
  ]],
  ["For employers", [
    ["Ask a candidate", "One request link; they share a ready bench.", "/employer/new"],
    ["People Ops", "Send on behalf, candidate consent first.", "/people-ops/new"],
    ["The employer packet", "Consented, expiring, with a call guide.", "/#for-employers"],
  ]],
  ["For references", [
    ["How it works", "Quick taps or short written answers, about 5 minutes.", "/#reference-choices"],
    ["Fill it together", "15-minute call; they type while you talk.", "/#reference-choices"],
    ["Book a call", "Skip the form; talk to the employer instead.", "/#reference-choices"],
  ]],
];

function ColumnLinks({ items, onNavigate }: { items: Item[]; onNavigate: () => void }) {
  return (
    <ul className="space-y-1">
      {items.map(([label, desc, href]) => (
        <li key={label}>
          <Link href={href} onClick={onNavigate}
            className="flex min-h-[44px] gap-3 rounded-xl px-3 py-2.5 hover:bg-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-teal dark:hover:bg-[#12333F]">
            <span aria-hidden className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-tint text-teal dark:bg-[#12333F]">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M4 12.5l5 5L20 6.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </span>
            <span>
              <span className="block font-head text-sm font-bold text-ink dark:text-[#E6F4F7]">{label}</span>
              <span className="block text-sm leading-snug text-muted dark:text-[#BFE6EF]">{desc}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSection, setMobileSection] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const user = useCurrentUser();

  const cancelClose = useCallback(() => { if (closeTimer.current) { clearTimeout(closeTimer.current); closeTimer.current = null; } }, []);
  const openMenu = () => { cancelClose(); setOpen(true); };
  const scheduleClose = () => {
    cancelClose();
    if (pinned) return;
    closeTimer.current = setTimeout(() => setOpen(false), 450);
  };
  const closeMenu = useCallback(() => { cancelClose(); setPinned(false); setOpen(false); }, [cancelClose]);

  useEffect(() => () => cancelClose(), [cancelClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { closeMenu(); setMobileOpen(false); } };
    const onClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) closeMenu();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onClick); };
  }, [closeMenu]);

  const closeAll = () => { closeMenu(); setMobileOpen(false); };
  const onTriggerClick = () => {
    if (open && pinned) closeMenu();
    else { cancelClose(); setPinned(true); setOpen(true); }
  };

  return (
    <div ref={rootRef} className="relative"
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) scheduleClose(); }}>
      <header className="flex min-w-0 items-center justify-between gap-2 py-4 sm:gap-3 sm:py-5">
        <Link href={user ? "/dashboard" : "/"} className="flex min-h-[44px] w-fit items-center gap-2 font-head text-xl font-bold" aria-label={user ? "RefReady dashboard" : "RefReady home"}>
          <span className="grid h-9 w-9 place-items-center rounded-[10px] bg-teal text-white" aria-hidden>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M4 12.5l5 5L20 6.5" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </span><span className="truncate">Ref<span className="text-teal">Ready</span></span></Link>
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          <div onMouseEnter={openMenu} onMouseLeave={scheduleClose}>
            <button type="button" aria-expanded={open} aria-haspopup="true" onClick={onTriggerClick} onFocus={openMenu}
              className="flex min-h-[44px] items-center gap-1.5 rounded-full px-4 py-2 font-semibold hover:bg-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-teal dark:hover:bg-[#12333F]">
              Product
              <svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="none" className={`transition-transform ${open ? "rotate-180" : ""}`}><path d="M5 9l7 7 7-7" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </div>
          <Link href="/#how-it-works" className="flex min-h-[44px] items-center rounded-full px-4 py-2 font-semibold hover:bg-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-teal dark:hover:bg-[#12333F]">How it works</Link>
          <Link href="/faq" className="flex min-h-[44px] items-center rounded-full px-4 py-2 font-semibold hover:bg-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-teal dark:hover:bg-[#12333F]">FAQ</Link>
          <Link href="/contact" className="flex min-h-[44px] items-center rounded-full px-4 py-2 font-semibold hover:bg-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-teal dark:hover:bg-[#12333F]">Contact</Link>
        </nav>
        <div className="hidden items-center gap-2 lg:flex">
          {user ? (<>
            <Link href="/packets/new" className="btn !px-4 !py-2">New packet</Link>
            <AccountMenu user={user} />
          </>) : (<>
            <Link href="/login" className="btn-secondary !px-4 !py-2">Sign in</Link>
            <Link href="/login" className="btn !px-4 !py-2">Build my packet — free</Link>
          </>)}
        </div>
        <button type="button" aria-expanded={mobileOpen} aria-label={mobileOpen ? "Close menu" : "Open menu"}
          onClick={() => setMobileOpen(!mobileOpen)}
          className="grid h-11 w-11 place-items-center rounded-full bg-tint text-teal-deep focus:outline-none focus-visible:ring-2 focus-visible:ring-teal dark:bg-[#12333F] dark:text-[#E6F4F7] lg:hidden">
          {mobileOpen
            ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /></svg>
            : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /></svg>}
        </button>
      </header>

      {open && (
        <div onMouseEnter={openMenu} onMouseLeave={scheduleClose} onFocus={openMenu}
          className="absolute inset-x-0 top-full z-40 hidden lg:block"
          role="menu" aria-label="Product">
          {/* Invisible bridge over the header padding so the pointer can travel trigger -> panel */}
          <div aria-hidden className="absolute inset-x-0 -top-8 h-8" />
          <div className="overflow-hidden rounded-[1.5rem] bg-white shadow-[0_16px_48px_rgba(8,63,79,0.18)] dark:bg-[#102A33]">
            <div className="grid grid-cols-3 gap-6 p-6">
              {COLUMNS.map(([title, items]) => (
                <div key={title}>
                  <h2 className="px-3 font-head text-xs font-bold uppercase tracking-wide text-teal">{title}</h2>
                  <div className="mt-2"><ColumnLinks items={items} onNavigate={closeAll} /></div>
                </div>
              ))}
            </div>
            {user ? (
              <div className="flex items-center gap-4 bg-teal-deep px-6 py-4 text-white">
                <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-mint font-head text-sm font-bold text-teal-deep">
                  {(user.name ?? user.email).split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-head font-bold">Welcome back{user.name ? `, ${user.name.split(" ")[0]}` : ""}</p>
                  <p className="truncate text-sm text-[#BFE6EF]">{user.email}</p>
                </div>
                <Link href="/dashboard" onClick={closeAll} className="btn shrink-0 !bg-mint !text-teal-deep hover:!bg-white">Open dashboard</Link>
                <Link href="/settings" onClick={closeAll} className="shrink-0 rounded-full px-4 py-2.5 font-semibold text-white hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-mint">Settings</Link>
                <form action="/api/auth/logout" method="post" className="shrink-0">
                  <button type="submit" className="rounded-full px-4 py-2.5 font-semibold text-white hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-mint">Sign out</button>
                </form>
              </div>
            ) : (
              <div className="flex items-center gap-4 bg-teal-deep px-6 py-4 text-white">
                <div className="min-w-0 flex-1">
                  <p className="font-head font-bold">Free while in beta <span className="font-normal text-[#BFE6EF]">— no card required</span></p>
                  <p className="text-sm text-[#BFE6EF]">Consent captured, backup on the bench, packet ready to share.</p>
                </div>
                <div aria-hidden className="hidden w-40 shrink-0 sm:block">
                  <p className="text-right font-head text-sm font-bold">1 of 2 ready</p>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/20"><div className="h-full w-1/2 rounded-full bg-mint" /></div>
                </div>
                <Link href="/login" onClick={closeAll} className="btn shrink-0 !bg-mint !text-teal-deep hover:!bg-white">Build my packet — free</Link>
              </div>
            )}
          </div>
        </div>
      )}

      {mobileOpen && (
        <nav className="mb-4 rounded-[1.5rem] bg-white p-4 shadow-[0_16px_48px_rgba(8,63,79,0.16)] dark:bg-[#102A33] lg:hidden" aria-label="Mobile">
          {COLUMNS.map(([title, items], i) => (
            <div key={title} className="border-b border-tint last:border-0 dark:border-[#12333F]">
              <button type="button" aria-expanded={mobileSection === i}
                onClick={() => setMobileSection(mobileSection === i ? -1 : i)}
                className="flex min-h-[52px] w-full items-center justify-between px-3 py-3 text-left font-head font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-teal">
                {title}
                <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" className={`transition-transform ${mobileSection === i ? "rotate-180" : ""}`}><path d="M5 9l7 7 7-7" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
              {mobileSection === i && <div className="pb-3"><ColumnLinks items={items} onNavigate={closeAll} /></div>}
            </div>
          ))}
          <div className="grid gap-1 py-3">
            {[["How it works", "/#how-it-works"], ["FAQ", "/faq"], ["Contact", "/contact"], ...(user ? [["Dashboard", "/dashboard"], ["Settings & privacy", "/settings"]] : [["Sign in", "/login"]])].map(([label, href]) => (
              <Link key={label} href={href} onClick={closeAll}
                className="flex min-h-[52px] items-center rounded-xl px-3 font-head font-bold hover:bg-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-teal dark:hover:bg-[#12333F]">{label}</Link>
            ))}
          </div>
          {user ? (<>
            <p className="px-3 pb-2 text-sm text-muted dark:text-[#BFE6EF]">Signed in as {user.email}</p>
            <Link href="/packets/new" onClick={closeAll} className="btn w-full">New packet</Link>
            <form action="/api/auth/logout" method="post" className="mt-2">
              <button type="submit" className="btn-secondary w-full !text-red-600">Sign out</button>
            </form>
          </>) : (
            <Link href="/login" onClick={closeAll} className="btn w-full">Build my packet — free</Link>
          )}
        </nav>
      )}
    </div>
  );
}
