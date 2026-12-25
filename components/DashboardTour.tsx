"use client";
import { useCallback, useEffect, useRef, useState } from "react";

const STORAGE_KEY = "refready.dashboardTour.v1";

type Step = { target: string; extra?: string; title: string; body: string };
const STEPS: Step[] = [
  { target: "readiness", title: "Your readiness checklist", body: "Three steps from zero to a packet employers can open. This ring fills as you go." },
  { target: "create", title: "Create your first packet", body: "Start here — name the employer and role. It takes about two minutes." },
  { target: "referees", title: "Add your references — two primaries and a backup", body: "RefReady sends the invites and handles consent, so nobody is chased by surprise." },
  { target: "share", title: "Share the expiring link", body: "The employer opens one consented packet. Links expire, and you can revoke them anytime." },
  { target: "example", title: "See what employers get", body: "A sample packet with honest status — ready count, consent line, and expiry." },
  { target: "other", extra: "nav", title: "Other ways in", body: "Employer asked you, or sending for a new hire? Start from here. Your account and settings live in the top navigation." },
];

type Rect = { top: number; left: number; width: number; height: number };
const rectOf = (el: Element): Rect => { const r = el.getBoundingClientRect(); return { top: r.top, left: r.left, width: r.width, height: r.height }; };
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("reduce-motion");

export default function DashboardTour() {
  const [prompt, setPrompt] = useState(false);
  const [step, setStep] = useState<number | null>(null);
  const [available, setAvailable] = useState<Step[]>(STEPS);
  const [rect, setRect] = useState<Rect | null>(null);
  const [extraRect, setExtraRect] = useState<Rect | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const replayRef = useRef<HTMLButtonElement>(null);

  useEffect(() => { try { if (!localStorage.getItem(STORAGE_KEY)) setPrompt(true); } catch { setPrompt(true); } }, []);
  const persist = (v: string) => { try { localStorage.setItem(STORAGE_KEY, v); } catch { /* private mode */ } };

  const measure = useCallback(() => {
    if (step === null) return;
    const s = available[step]; if (!s) return;
    const el = document.querySelector(`[data-tour="${s.target}"]`);
    setRect(el ? rectOf(el) : null);
    const ex = s.extra ? document.querySelector(`[data-tour="${s.extra}"]`) : null;
    setExtraRect(ex ? rectOf(ex) : null);
  }, [step, available]);

  const start = useCallback(() => {
    const steps = STEPS.filter((s) => document.querySelector(`[data-tour="${s.target}"]`));
    setAvailable(steps.length ? steps : STEPS);
    setPrompt(false);
    setStep(0);
  }, []);

  const end = useCallback((done: boolean) => {
    persist(done ? "completed" : "dismissed");
    setStep(null); setRect(null); setExtraRect(null);
    replayRef.current?.focus();
  }, []);

  useEffect(() => {
    const onStart = () => start();
    window.addEventListener("refready:start-tour", onStart);
    if (new URLSearchParams(window.location.search).get("tour") === "1") {
      const t = setTimeout(start, 50);
      window.history.replaceState(null, "", window.location.pathname);
      return () => { clearTimeout(t); window.removeEventListener("refready:start-tour", onStart); };
    }
    return () => window.removeEventListener("refready:start-tour", onStart);
  }, [start]);

  useEffect(() => {
    if (step === null) return;
    const s = available[step]; if (!s) return;
    const el = document.querySelector(`[data-tour="${s.target}"]`);
    el?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "center" });
    const t = setTimeout(measure, reducedMotion() ? 0 : 350);
    measure();
    cardRef.current?.querySelector<HTMLElement>("[data-tour-next]")?.focus();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => { clearTimeout(t); window.removeEventListener("resize", measure); window.removeEventListener("scroll", measure, true); };
  }, [step, available, measure]);

  useEffect(() => {
    if (step === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); end(false); }
      else if (e.key === "ArrowRight") { e.preventDefault(); if (step < available.length - 1) setStep(step + 1); else end(true); }
      else if (e.key === "ArrowLeft" && step > 0) { e.preventDefault(); setStep(step - 1); }
      else if (e.key === "Tab" && cardRef.current) {
        const f = [...cardRef.current.querySelectorAll<HTMLElement>("button:not([disabled])")];
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [step, available.length, end]);

  const current = step !== null ? available[step] : null;
  const pad = 6;
  const phone = typeof window !== "undefined" && window.innerWidth < 640;
  const tipStyle: React.CSSProperties = rect && !phone ? (() => {
    const w = 360, vh = window.innerHeight, vw = window.innerWidth;
    const below = rect.top + rect.height + 14;
    const top = below + 220 < vh ? below : Math.max(12, rect.top - 234);
    const left = Math.min(Math.max(12, rect.left), vw - w - 12);
    return { top, left, width: w };
  })() : {};

  return (<>
    {prompt && step === null && (
      <div className="relative mt-4 flex w-fit max-w-full flex-col gap-2 rounded-2xl bg-white/85 py-2.5 pl-3 pr-11 shadow-[0_2px_12px_rgba(8,63,79,0.08)] dark:bg-[#102A33] sm:flex-row sm:items-center sm:gap-3 sm:rounded-full sm:py-1.5" role="region" aria-label="Dashboard tour">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-tint text-teal dark:bg-[#12333F]">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/></svg>
          </span>
          New here? 30-second tour
        </p>
        <div className="flex w-full flex-col gap-1.5 min-[430px]:flex-row min-[430px]:items-center sm:w-auto">
          <button type="button" onClick={start} className="btn w-full !min-h-[36px] !px-3.5 !py-1.5 text-sm sm:w-auto">Take tour</button>
          <button type="button" onClick={() => { persist("dismissed"); setPrompt(false); }} className="inline-flex min-h-[36px] w-full items-center justify-center px-2 text-sm font-semibold text-muted underline-offset-4 hover:text-teal-deep hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal sm:w-auto">Maybe later</button>
        </div>
        <button type="button" aria-label="Dismiss tour prompt" onClick={() => { persist("dismissed"); setPrompt(false); }}
          className="absolute right-1 top-1 grid h-9 w-9 place-items-center rounded-full text-muted hover:bg-tint hover:text-teal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal dark:hover:bg-[#12333F] sm:top-1/2 sm:-translate-y-1/2">
          <svg aria-hidden width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /></svg>
        </button>
      </div>)}
    {!prompt && step === null && (
      <button ref={replayRef} type="button" onClick={start} className="mt-1 inline-flex min-h-[44px] items-center text-sm font-semibold text-teal underline underline-offset-2 hover:text-teal-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal">Take the tour</button>)}
    {prompt && step === null && <button ref={replayRef} type="button" onClick={start} className="sr-only">Take the tour</button>}

    {current && step !== null && rect && (<>
      <div aria-hidden className="pointer-events-none fixed z-40 rounded-xl2 border-[3px] border-mint"
        style={{ top: rect.top - pad, left: Math.max(2, rect.left - pad), width: Math.min(rect.width + pad * 2, window.innerWidth - 4), height: rect.height + pad * 2, boxShadow: "0 0 0 9999px rgba(8,63,79,0.55)" }} />
      {extraRect && <div aria-hidden className="pointer-events-none fixed z-40 rounded-xl border-[3px] border-mint"
        style={{ top: extraRect.top - pad, left: Math.max(2, extraRect.left - pad), width: Math.min(extraRect.width + pad * 2, window.innerWidth - 4), height: extraRect.height + pad * 2 }} />}
      <div ref={cardRef} role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-body"
        className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-[60] max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-xl2 bg-white p-5 shadow-[0_12px_40px_rgba(8,63,79,0.35)] dark:bg-[#102A33] sm:inset-x-auto sm:bottom-auto sm:max-h-none"
        style={tipStyle}>
        <p className="text-xs font-bold uppercase tracking-wide text-teal" aria-live="polite">Step {step + 1} of {available.length}</p>
        <h2 id="tour-title" className="mt-1 text-lg font-bold">{current.title}</h2>
        <p id="tour-body" className="mt-1 text-sm text-muted">{current.body}</p>
        <div className="mt-4 flex items-center gap-1.5" aria-hidden>
          {available.map((s, i) => <span key={s.target} className={`h-2 rounded-full ${i === step ? "w-6 bg-teal" : "w-2 bg-tint dark:bg-[#12333F]"}`} />)}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2 [&>button]:min-h-[44px]">
          {step > 0 && <button type="button" onClick={() => setStep(step - 1)} className="btn-secondary !px-4 !py-2 text-sm">Back</button>}
          <button type="button" data-tour-next onClick={() => step < available.length - 1 ? setStep(step + 1) : end(true)} className="btn !px-5 !py-2 text-sm">
            {step < available.length - 1 ? "Next" : "Finish"}</button>
          <button type="button" onClick={() => end(false)} className="ml-auto min-h-[44px] px-2 text-sm font-semibold text-muted underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal">Skip tour</button>
        </div>
      </div>
    </>)}
  </>);
}
