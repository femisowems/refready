"use client";
import { useEffect, useId, useRef, useState } from "react";

export const REFERENCE_EXPLAINER =
  "The people who'll vouch for your work — usually a former manager, client, or senior teammate. We ask their permission first.";

/** Accessible ⓘ explainer: opens on hover, focus, or tap; Esc / outside closes. */
export default function InfoTip({ label = "What is a reference?", text = REFERENCE_EXPLAINER }: { label?: string; text?: string }) {
  const [open, setOpen] = useState(false);
  const [shift, setShift] = useState(0);
  const pinned = useRef(false);
  const suppressFocus = useRef(false);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    // Clamp popover inside viewport (16px margins) wherever the ⓘ sits.
    const r = btnRef.current?.getBoundingClientRect();
    if (r) {
      const w = Math.min(288, window.innerWidth - 32);
      setShift(Math.min(0, window.innerWidth - 16 - (r.left + w)) + Math.max(0, 16 - r.left));
    }
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) { pinned.current = false; setOpen(false); }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        pinned.current = false; setOpen(false);
        suppressFocus.current = true; btnRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  return (
    <span
      ref={wrapRef}
      className="relative inline-flex align-middle"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => { if (!pinned.current) setOpen(false); }}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node) && !pinned.current) setOpen(false); }}
    >
      <button
        ref={btnRef}
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-describedby={open ? id : undefined}
        onFocus={() => { if (!suppressFocus.current) setOpen(true); suppressFocus.current = false; }}
        onClick={() => { pinned.current = !pinned.current; setOpen(pinned.current); }}
        className="inline-flex h-11 w-11 items-center justify-center rounded-full text-teal focus:outline-none focus-visible:ring-2 focus-visible:ring-teal"
      >
        <span aria-hidden className="grid h-5 w-5 place-items-center rounded-full border-2 border-current font-head text-[11px] font-extrabold leading-none">i</span>
      </button>
      {open && (
        <span
          id={id}
          role="tooltip"
          style={{ transform: `translateX(${shift}px)` }}
          className="absolute left-0 top-full z-30 w-72 max-w-[calc(100vw-2rem)] rounded-2xl bg-teal-deep p-4 text-left font-sans text-sm font-normal leading-relaxed text-white shadow-[0_12px_32px_rgba(8,63,79,0.35)]"
        >
          {text}
        </span>
      )}
    </span>
  );
}
