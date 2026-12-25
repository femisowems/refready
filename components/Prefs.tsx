"use client";
import { useEffect, useState } from "react";
type Prefs = { dark?: boolean; largeText?: boolean; highContrast?: boolean; reduceMotion?: boolean };
export default function Prefs() {
  const [p, setP] = useState<Prefs>({});
  useEffect(() => { try { setP(JSON.parse(localStorage.getItem("refready-prefs") ?? "{}")); } catch {} }, []);
  function toggle(key: keyof Prefs) {
    const next = { ...p, [key]: !p[key] }; setP(next);
    localStorage.setItem("refready-prefs", JSON.stringify(next));
    const h = document.documentElement;
    h.classList.toggle("dark", !!next.dark); h.classList.toggle("large-text", !!next.largeText);
    h.classList.toggle("high-contrast", !!next.highContrast); h.classList.toggle("reduce-motion", !!next.reduceMotion);
  }
  const rows: [keyof Prefs, string][] = [["dark", "Dark theme"], ["largeText", "Large text"], ["highContrast", "High contrast"], ["reduceMotion", "Reduce motion"]];
  return (<div className="space-y-3">{rows.map(([k, label]) => (
    <label key={k} className="flex min-h-[44px] items-center justify-between gap-3 text-sm font-semibold">{label}
      <input type="checkbox" className="h-6 w-6" checked={!!p[k]} onChange={() => toggle(k)} /></label>))}</div>);
}
