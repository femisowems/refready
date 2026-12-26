"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { activeAppNav } from "@/lib/app-nav";

export default function AppFooter() {
  const pathname = usePathname();
  const active = activeAppNav(pathname);
  const miniNav: [string, string, string | null][] = [["Home", "/dashboard", "home"], ["Ask", "/ask", "ask"], ["Share", "/share", "share"], ["Settings", "/settings", null]];
  const legal: [string, string][] = [["Privacy", "/privacy"], ["Terms", "/terms"], ["Contact", "/contact"]];
  return (<footer className="mt-16 overflow-hidden rounded-t-[2rem] bg-teal-deep text-white">
    <div className="flex flex-col gap-2 px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8">
      <Link href="/dashboard" className="flex min-h-[44px] w-fit items-center gap-2 rounded-full font-head text-xl font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-mint" aria-label="RefReady dashboard">
        <span className="grid h-9 w-9 place-items-center rounded-[10px] bg-mint text-teal-deep" aria-hidden>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M4 12.5l5 5L20 6.5" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </span><span>Ref<span className="text-mint">Ready</span></span></Link>
      <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-1">
        {miniNav.map(([label, href, key]) => {
          const isActive = key ? key === active : pathname === href;
          return (<Link key={label} href={href} aria-current={isActive ? (pathname === href ? "page" : true) : undefined}
            className={`flex min-h-[44px] items-center rounded-full px-3 font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-mint ${isActive ? "bg-white/15 text-white underline decoration-mint decoration-2 underline-offset-4" : "text-[#D9EFF5] hover:bg-white/10 hover:text-white"}`}>{label}</Link>);
        })}
      </nav>
    </div>
    <div className="flex flex-col gap-1 border-t border-white/15 px-5 py-4 text-sm text-[#BFE6EF] sm:flex-row sm:items-center sm:justify-between sm:px-8">
      <p className="flex min-h-[44px] flex-wrap items-center gap-x-2">Free while in beta <span aria-hidden>·</span> Not a background check <span aria-hidden>·</span> Built by StarterDev</p>
      <nav aria-label="Legal" className="flex flex-wrap items-center gap-x-1">
        {legal.map(([label, href]) => (
          <Link key={label} href={href} aria-current={pathname === href ? "page" : undefined} className="flex min-h-[44px] items-center rounded-full px-3 font-semibold text-[#D9EFF5] hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-mint">{label}</Link>
        ))}
      </nav>
    </div>
  </footer>);
}
