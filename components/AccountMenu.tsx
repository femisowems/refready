"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type User = { name: string | null; email: string };

export function useCurrentUser() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setUser(d.user ?? null))
      .catch(() => setUser(null));
  }, []);
  return user;
}

export default function AccountMenu({ user, firstNameOnly = false }: { user: User; firstNameOnly?: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { const h = (e: Event) => { if ((e as CustomEvent).detail !== "account") setOpen(false); }; window.addEventListener("refready:menu-open", h); return () => window.removeEventListener("refready:menu-open", h); }, []);
  const initials = (user.name ?? user.email)
    .split(/[\s@.]+/).filter(Boolean).slice(0, 2)
    .map((w) => w[0]).join("").toUpperCase();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && open) { setOpen(false); btnRef.current?.focus(); } };
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onClick); };
  }, [open]);

  return (
    <div ref={ref} className="relative"
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false); }}>
      <button ref={btnRef} type="button" aria-expanded={open} aria-haspopup="menu" aria-controls="rr-account-menu" aria-label={`Account menu for ${user.name ?? user.email}`}
        onClick={() => { if (!open) window.dispatchEvent(new CustomEvent("refready:menu-open", { detail: "account" })); setOpen(!open); }}
        className="flex min-h-[44px] min-w-[44px] items-center gap-2 rounded-full bg-tint py-1.5 pl-1.5 pr-3 min-[430px]:pr-4 font-semibold text-teal-deep hover:bg-[#D3EAF0] focus:outline-none focus-visible:ring-2 focus-visible:ring-teal dark:bg-[#12333F] dark:text-[#E6F4F7]">
        <span aria-hidden className="grid h-8 w-8 place-items-center rounded-full bg-teal font-head text-xs font-bold text-white">{initials}</span>
        <span className={`max-w-[7rem] truncate ${firstNameOnly ? "hidden min-[430px]:inline" : ""}`}>{firstNameOnly ? (user.name?.trim().split(/\s+/)[0] ?? user.email) : (user.name ?? user.email)}</span>
        <svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="none" className={`transition-transform ${open ? "rotate-180" : ""}`}><path d="M5 9l7 7 7-7" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      {open && (
        <div onKeyDown={(e) => { if (!["ArrowDown","ArrowUp","Home","End"].includes(e.key)) return; const items = Array.from(ref.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []); const i = items.indexOf(document.activeElement as HTMLElement); if (i < 0) return; e.preventDefault(); const n = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : (i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length; items[n]?.focus(); }} id="rr-account-menu" role="menu" aria-label="Account"
          className="fixed inset-x-3 top-[8.5rem] z-50 pt-2 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:w-[18rem]">
          <div className="rr-menu-panel max-h-[min(calc(100dvh-11rem),32rem)] overflow-y-auto overscroll-contain rounded-2xl border border-tint bg-white p-2 dark:border-[#12333F] sm:max-h-[min(75dvh,32rem)] shadow-[0_16px_48px_rgba(8,63,79,0.20)] dark:bg-[#102A33]">
          <div className="px-3 py-2.5">
            <p className="truncate font-head font-bold" title={user.name ?? undefined}>{user.name ?? "Your account"}</p>
            <p className="truncate text-sm text-muted dark:text-[#BFE6EF]" title={user.email}>{user.email}</p>
          </div>
          <div className="border-t border-tint py-1 dark:border-[#12333F]">
            {[["Settings", "/settings"], ["Help / FAQ", "/faq"], ["Take tour", "/dashboard?tour=1"]].map(([label, href]) => (
              <Link key={label} href={href} onClick={() => setOpen(false)} role="menuitem"
                className="flex min-h-[44px] items-center rounded-xl px-3 font-semibold hover:bg-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-teal dark:hover:bg-[#12333F]">{label}</Link>
            ))}
          </div>
          <form action="/api/auth/logout" method="post" className="border-t border-tint pt-1 dark:border-[#12333F]">
            <button type="submit" role="menuitem"
              className="flex min-h-[44px] w-full items-center rounded-xl px-3 text-left font-semibold text-red-600 hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400 dark:hover:bg-red-950">
              Sign out
            </button>
          </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function AppAccountMenu() {
  const user = useCurrentUser();
  if (!user) return null;
  return <AccountMenu user={user} />;
}
