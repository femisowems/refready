export type AppNavKey = "dashboard" | "packets" | "help";

/**
 * The signed-in app bar has three destinations. Keep its active state tied
 * strictly to the current route so unrelated pages (especially Settings)
 * never inherit another link's underline.
 */
export function activeAppNav(pathname: string | null | undefined): AppNavKey | null {
  if (!pathname) return null;
  if (pathname === "/dashboard") return "dashboard";
  if (pathname === "/packets" || pathname.startsWith("/packets/")) return "packets";
  if (
    pathname === "/help" ||
    pathname.startsWith("/help/") ||
    pathname === "/faq" ||
    pathname.startsWith("/faq/") ||
    pathname === "/contact" ||
    pathname.startsWith("/contact/")
  ) {
    return "help";
  }
  return null;
}
