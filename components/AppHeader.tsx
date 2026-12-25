"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import AccountMenu, { useCurrentUser } from "./AccountMenu";

type Activity = { id: string; message: string; createdAt: string; packetId: string; employerName: string };

function ActivityBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Activity[] | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/activity")
      .then((r) => r.json())
      .then((d) => setItems(Array.isArray(d.activities) ? d.activities : []))
      .catch(() => setItems([]));
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onClick); };
  }, []);

  const hasActivity = !!items?.length;
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-expanded={open} aria-haspopup="true"
        aria-label={hasActivity ? `Activity, ${items!.length} recent updates` : "Activity"}
        onClick={() => setOpen(!open)}
        className="relative grid h-11 w-11 place-items-center rounded-full bg-tint text-teal-deep hover:bg-[#D3EAF0] focus:outline-none focus-visible:ring-2 focus-visible:ring-teal dark:bg-[#12333F] dark:text-[#E6F4F7]">
        <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none">
          <path d="M6 16v-5a6 6 0 1 1 12 0v5l1.5 3h-15L6 16Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          <path d="M10 21a2.2 2.2 0 0 0 4 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        {hasActivity && <span aria-hidden className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-mint ring-2 ring-white dark:ring-[#0B1E26]" />}
      </button>
      {open && (
        <div role="dialog" aria-label="Recent activity"
          className="fixed inset-x-3 top-[4.75rem] z-50 max-h-[min(70dvh,32rem)] overflow-y-auto rounded-2xl bg-white p-2 shadow-[0_16px_48px_rgba(8,63,79,0.22)] dark:bg-[#102A33] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[22rem]">
          <div className="flex items-center justify-between px-3 py-2">
            <h2 className="font-head font-bold">Recent activity</h2>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close activity"
              className="grid h-11 w-11 place-items-center rounded-full hover:bg-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-teal dark:hover:bg-[#12333F]">
              <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /></svg>
            </button>
          </div>
          {items === null ? (
            <p className="px-3 pb-4 text-sm text-muted">Loading activity…</p>
          ) : items.length === 0 ? (
            <p className="px-3 pb-4 text-sm text-muted">Nothing yet — invites, responses, and packet views will show up here.</p>
          ) : (
            <ul className="divide-y divide-tint dark:divide-[#12333F]">
              {items.map((a) => (
                <li key={a.id}>
                  <Link href={`/packets/${a.packetId}`} onClick={() => setOpen(false)}
                    className="block min-h-[44px] rounded-xl px-3 py-2.5 hover:bg-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-teal dark:hover:bg-[#12333F]">
                    <span className="block text-sm font-semibold">{a.message}</span>
                    <span className="mt-0.5 block text-xs text-muted">
                      {a.employerName} · {new Date(a.createdAt).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export type AppNavActive = "dashboard" | "packets" | "settings" | "new-packet";

export default function AppHeader({ active }: { active?: AppNavActive } = {}) {
  const user = useCurrentUser();
  const pathname = usePathname();
  const links: [AppNavActive, string, string][] = [
    ["dashboard", "Dashboard", "/dashboard"],
    ["packets", "Packets", "/dashboard"],
    ["settings", "Help", "/faq"],
  ];
  const startTour = () => window.dispatchEvent(new CustomEvent("refready:start-tour"));

  return (
    <header className="flex flex-wrap items-center gap-x-2 gap-y-1 py-4 sm:gap-x-4" data-tour="nav">
      <Link href="/dashboard" className="flex min-h-[44px] items-center gap-2 font-head text-xl font-bold" aria-label="RefReady dashboard">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-teal text-white" aria-hidden>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M4 12.5l5 5L20 6.5" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </span>
        <span className="hidden min-[430px]:inline">Ref<span className="text-teal">Ready</span></span>
      </Link>

      <nav className="order-3 flex w-full items-center gap-1 border-t border-tint pt-1 dark:border-[#12333F] sm:order-none sm:w-auto sm:border-0 sm:pt-0" aria-label="App">
        {links.map(([key, label, href]) => {
          const isActive = key === active || (key === "settings" && pathname === "/faq");
          return (
            <Link key={key} href={href} aria-current={isActive ? "page" : undefined}
              className={`flex min-h-[44px] items-center px-2.5 font-semibold underline-offset-8 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal sm:px-3 ${isActive ? "text-teal-deep underline decoration-mint decoration-[3px] dark:text-white" : "text-muted hover:text-teal-deep hover:underline dark:hover:text-white"}`}>
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
        {pathname === "/dashboard" ? (
          <button type="button" onClick={startTour}
            className="hidden min-h-[44px] items-center px-2 text-sm font-semibold text-teal underline-offset-4 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-teal md:flex">
            Take tour
          </button>
        ) : (
          <Link href="/dashboard?tour=1"
            className="hidden min-h-[44px] items-center px-2 text-sm font-semibold text-teal underline-offset-4 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-teal md:flex">
            Take tour
          </Link>
        )}
        <ActivityBell />
        {user && <AccountMenu user={user} firstNameOnly />}
        <Link href="/packets/new" aria-current={active === "new-packet" ? "page" : undefined}
          className="btn !min-h-[44px] !px-3.5 !py-2 text-sm sm:!px-4">
          <span aria-hidden>+</span><span className="sm:hidden">New</span><span className="hidden sm:inline">New packet</span>
        </Link>
      </div>
    </header>
  );
}
