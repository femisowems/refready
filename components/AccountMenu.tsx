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
  const initials = (user.name ?? user.email)
    .split(/[\s@.]+/).filter(Boolean).slice(0, 2)
    .map((w) => w[0]).join("").toUpperCase();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onClick); };
  }, []);

  return (
    <div ref={ref} className="relative"
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false); }}>
      <button type="button" aria-expanded={open} aria-haspopup="true" aria-label="Account menu"
        onClick={() => setOpen(!open)}
        className="flex min-h-[44px] items-center gap-2 rounded-full bg-tint py-1.5 pl-1.5 pr-4 font-semibold text-teal-deep hover:bg-[#D3EAF0] focus:outline-none focus-visible:ring-2 focus-visible:ring-teal dark:bg-[#12333F] dark:text-[#E6F4F7]">
        <span aria-hidden className="grid h-8 w-8 place-items-center rounded-full bg-teal font-head text-xs font-bold text-white">{initials}</span>
        <span className={`max-w-[7rem] truncate ${firstNameOnly ? "hidden min-[430px]:inline" : ""}`}>{firstNameOnly ? (user.name?.trim().split(/\s+/)[0] ?? user.email) : (user.name ?? user.email)}</span>
        <svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="none" className={`transition-transform ${open ? "rotate-180" : ""}`}><path d="M5 9l7 7 7-7" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      {open && (
        <div role="menu" aria-label="Account"
          className="absolute right-0 top-full z-50 w-[min(18rem,calc(100vw-2rem))] pt-2">
          <div className="rounded-2xl bg-white p-2 shadow-[0_16px_48px_rgba(8,63,79,0.20)] dark:bg-[#102A33]">
          <div className="px-3 py-2.5">
            <p className="truncate font-head font-bold">{user.name ?? "Your account"}</p>
            <p className="truncate text-sm text-muted dark:text-[#BFE6EF]">{user.email}</p>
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
