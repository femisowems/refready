"use client";
import { useEffect, useState } from "react";

type Prefs = { dark?: boolean; largeText?: boolean; highContrast?: boolean; reduceMotion?: boolean };

export default function Prefs() {
  const [p, setP] = useState<Prefs>({});

  useEffect(() => {
    try { setP(JSON.parse(localStorage.getItem("refready-prefs") ?? "{}")); } catch {}
  }, []);

  function toggle(key: keyof Prefs) {
    const next = { ...p, [key]: !p[key] };
    setP(next);
    localStorage.setItem("refready-prefs", JSON.stringify(next));
    const h = document.documentElement;
    h.classList.toggle("dark", !!next.dark);
    h.classList.toggle("large-text", !!next.largeText);
    h.classList.toggle("high-contrast", !!next.highContrast);
    h.classList.toggle("reduce-motion", !!next.reduceMotion);
  }

  const rows: [keyof Prefs, string, string][] = [
    ["dark", "Dark theme", "Use a darker colour scheme."],
    ["largeText", "Large text", "Make text easier to read."],
    ["highContrast", "High contrast", "Increase contrast across the app."],
    ["reduceMotion", "Reduce motion", "Limit animation and movement."],
  ];

  return (
    <div className="divide-y divide-tint dark:divide-[#12333F]">
      {rows.map(([key, label, description]) => {
        const checked = !!p[key];
        const descriptionId = `pref-${key}-description`;
        return (
          <label
            key={key}
            className="flex min-h-[56px] cursor-pointer items-center justify-between gap-4 py-2"
          >
            <span className="min-w-0">
              <span className="block text-sm font-semibold">{label}</span>
              <span id={descriptionId} className="mt-0.5 block text-sm font-normal text-muted">
                {description}
              </span>
            </span>
            <input
              type="checkbox"
              role="switch"
              aria-describedby={descriptionId}
              className="peer sr-only"
              checked={checked}
              onChange={() => toggle(key)}
            />
            <span
              aria-hidden="true"
              className="relative h-8 w-[52px] shrink-0 rounded-full border border-[#B9D6DE] bg-tint shadow-inner transition-colors duration-200 peer-checked:border-teal peer-checked:bg-teal peer-focus-visible:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-teal peer-focus-visible:ring-offset-2 peer-checked:[&>span]:translate-x-5 motion-reduce:transition-none dark:border-[#2A5564] dark:bg-[#12333F] dark:peer-checked:border-mint dark:peer-checked:bg-teal"
            >
              <span className="absolute left-1 top-1 h-[22px] w-[22px] rounded-full bg-white shadow transition-transform duration-200 motion-reduce:transition-none" />
            </span>
          </label>
        );
      })}
    </div>
  );
}
