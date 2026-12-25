"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Avatar, StatusPill } from "./ui";

// Landing packet preview with 1/2 -> 2/2 navigation (from the approved mockup).
const STATES = [
  { ready: 1, daniel: "quiet", danielLabel: "Quiet · 4 days", cta: null as string | null },
  { ready: 2, daniel: "completed", danielLabel: "Completed ✓", cta: "Share packet" },
];
export default function PacketPreview() {
  const [i, setI] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [tilt, setTilt] = useState("");
  const cardRef = useRef<HTMLElement>(null);
  useEffect(() => { const t = requestAnimationFrame(() => setMounted(true)); return () => cancelAnimationFrame(t); }, []);
  const s = STATES[i];
  const pct = mounted ? s.ready * 50 : 0;
  const onPointerMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = cardRef.current?.getBoundingClientRect(); if (!r) return;
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    setTilt(`perspective(900px) rotateY(${(x * 4).toFixed(2)}deg) rotateX(${(-y * 4).toFixed(2)}deg)`);
  };
  return (<div className="rr-float"><section ref={cardRef} onPointerMove={onPointerMove} onPointerLeave={() => setTilt("")}
    style={tilt ? { transform: tilt } : undefined}
    aria-label="Packet preview" className="card !p-4 sm:!p-8 transition-[transform,box-shadow] duration-300 ease-out hover:shadow-[0_20px_48px_rgba(8,63,79,0.20)] sm:!p-8">
    <div key={i} className="rr-slide-in">
    <div className="flex items-start justify-between gap-4">
      <div><p className="font-semibold text-teal">Northwind Health packet</p>
      <h2 className="text-2xl font-bold sm:text-3xl">{s.ready} of 2 ready</h2></div>
      <div className="relative grid h-16 w-16 place-items-center" role="img" aria-label={`${s.ready} of 2 references ready`}>
        <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90"><circle cx="32" cy="32" r="27" fill="none" stroke="#E6F4F7" strokeWidth="7"/>
        <circle cx="32" cy="32" r="27" fill="none" stroke="#0E7490" strokeWidth="7" strokeLinecap="round"
          strokeDasharray={`${(pct / 100) * 169.6} 169.6`} className="transition-all duration-700 ease-out"/></svg>
        <span className="absolute font-head font-bold">{s.ready}/2</span></div>
    </div>
    <div className="mt-4 h-2.5 rounded-full bg-tint" aria-hidden>
      <div className="h-2.5 rounded-full bg-teal transition-all duration-700 ease-out" style={{ width: `${pct}%` }} /></div>
    <p className="mt-3 text-sm text-muted">Consent re-confirmed for Northwind Health. Sample data — every button works.</p>
    <ul className="mt-6 grid gap-6 sm:grid-cols-3">
      <li className="flex min-w-0 gap-3"><Avatar name="Priya Nair" /><div>
        <p className="font-bold">Priya Nair <span className="text-sm font-medium text-muted">Primary #1</span></p>
        <p className="mt-1"><StatusPill status="completed" /></p>
        <p className="mt-1 text-sm text-muted">Engineering Manager, BrightCart</p></div></li>
      <li className="flex min-w-0 gap-3"><Avatar name="Daniel Okafor" /><div>
        <p className="font-bold">Daniel Okafor <span className="text-sm font-medium text-muted">Primary #2</span></p>
        <p className="mt-1"><StatusPill status={s.daniel} /></p>
        <p className="mt-1 text-sm text-muted">Product Lead, BrightCart</p></div></li>
      <li className="flex min-w-0 gap-3"><Avatar name="Sofia Ramirez" /><div>
        <p className="font-bold">Sofia Ramirez <span className="text-sm font-medium text-muted">Backup</span></p>
        <p className="mt-1"><StatusPill status="consented" /></p>
        <p className="mt-1 text-sm text-muted">Founder, Studio Norte (client)</p></div></li>
    </ul>
    <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      {s.cta ? <Link href="/login" className="btn w-full sm:w-auto">{s.cta}</Link> : <Link href="/dashboard" className="btn w-full sm:w-auto">Open the live dashboard</Link>}
      <div className="flex items-center justify-center gap-2 sm:ml-auto">
        <button type="button" aria-label="Previous packet state" disabled={i === 0} onClick={() => setI(0)}
          className="btn-secondary !min-h-[44px] !min-w-[44px] !px-3 disabled:opacity-40">←</button>
        <span className="text-sm font-semibold" aria-live="polite">{i + 1} / 2</span>
        <button type="button" aria-label="Next packet state" disabled={i === 1} onClick={() => setI(1)}
          className="btn-secondary !min-h-[44px] !min-w-[44px] !px-3 disabled:opacity-40">→</button>
      </div>
    </div>
    <div className="mt-3 flex justify-center gap-2" aria-hidden>
      {STATES.map((_, d) => <span key={d} className={`h-2 w-2 rounded-full ${d === i ? "bg-teal" : "bg-tint"}`} />)}
    </div>
    </div>
  </section></div>);
}
