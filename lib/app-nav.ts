export type AppNavKey = "home" | "ask" | "share";
/** Task-based signed-in menu (Set C): Home / Ask / Share. Route-derived only. */
export function activeAppNav(pathname: string | null | undefined): AppNavKey | null {
  if (!pathname) return null;
  if (pathname === "/dashboard" || pathname === "/packets" || pathname.startsWith("/packets/")) return "home";
  if (pathname === "/ask" || pathname.startsWith("/ask/") || pathname.startsWith("/self-request") || pathname.startsWith("/people-ops") || pathname === "/employer/new") return "ask";
  if (pathname === "/share" || pathname.startsWith("/share/")) return "share";
  return null;
}
