"use client";
import Link from "next/link";
import { useCurrentUser } from "./AccountMenu";
import { homePath } from "@/lib/author-auth";

// Logo goes to the dashboard when signed in, landing when signed out.
export default function LogoLink({ dark = false }: { dark?: boolean }) {
  const user = useCurrentUser();
  const href = homePath(!!user);
  return (<Link href={href} className="flex min-h-[44px] w-fit items-center gap-2 font-head text-xl font-bold"
    aria-label={user ? "RefReady dashboard" : "RefReady home"}>
    <span className={`grid h-9 w-9 place-items-center rounded-[10px] ${dark ? "bg-mint text-teal-deep" : "bg-teal text-white"}`} aria-hidden>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M4 12.5l5 5L20 6.5" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
    </span><span>Ref<span className={dark ? "text-mint" : "text-teal"}>Ready</span></span></Link>);
}
