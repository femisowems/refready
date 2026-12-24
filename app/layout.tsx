import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "RefReady — References, ready before they ask",
  description: "Collect consent, correct contact details, availability, and a backup reference — then share one expiring packet your employer can actually use. Free while in beta.",
  icons: { icon: "/icon.svg", shortcut: "/icon.svg", apple: "/icon.svg" },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body>{children}
    <script dangerouslySetInnerHTML={{ __html: `try{var p=JSON.parse(localStorage.getItem('refready-prefs')||'{}');var h=document.documentElement;if(p.dark)h.classList.add('dark');if(p.largeText)h.classList.add('large-text');if(p.highContrast)h.classList.add('high-contrast');if(p.reduceMotion)h.classList.add('reduce-motion');}catch(e){}` }} />
  </body></html>);
}
