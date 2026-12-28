"use client";
import Link from "next/link";

// Referee choice cards: solid pale-teal fills, solid teal icon circles,
// equal height, a small visual per card, CTA on every card aligned bottom.
function Icon({ d }: { d: string }) {
  return (<span className="grid h-11 w-11 place-items-center rounded-full bg-teal text-white" aria-hidden>
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d={d} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg></span>);
}
const CARDS = [
  { key: "solo", title: "Fill it myself", cta: "Start the form",
    copy: "Quick taps or short written answers — about 5 minutes, switch anytime.",
    icon: "M5 4h14v16H5z M9 9h6 M9 13h6 M9 17h3",
    visual: (<div aria-hidden className="space-y-2">
      <div className="flex gap-2"><span className="rounded-full bg-teal px-3 py-1 text-xs font-bold text-white">Reliable ✓</span>
      <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-teal-deep dark:bg-[#12333F] dark:text-white">Delivery</span></div>
      <div className="h-2.5 w-4/5 rounded-full bg-white dark:bg-[#12333F]" /><div className="h-2.5 w-3/5 rounded-full bg-white dark:bg-[#12333F]" /></div>) },
  { key: "together", title: "Fill it together on a call", cta: "Book a time",
    copy: "15 minutes with a recruiter/People Ops scribe by default — the candidate is NOT present unless you explicitly consent. You review before submit.",
    icon: "M4 5h16v11H8l-4 4z M8 9h8 M8 12h5",
    visual: (<div aria-hidden className="flex items-center gap-3">
      <span className="grid h-9 w-9 place-items-center rounded-full bg-teal text-xs font-bold text-white">JE</span>
      <span className="grid h-9 w-9 place-items-center rounded-full bg-mint text-xs font-bold text-teal-deep">PN</span>
      <div className="flex-1 space-y-2"><div className="h-2.5 rounded-full bg-white dark:bg-[#12333F]" />
      <div className="h-2.5 w-2/3 rounded-full bg-white dark:bg-[#12333F]" /></div></div>) },
  { key: "employer", title: "Book a call with the employer", cta: "Pick a slot",
    copy: "Skip the form. A short 10–15 minute call at a time that suits you.",
    icon: "M5 6h14v13H5z M5 10h14 M9 3v4 M15 3v4",
    visual: (<div aria-hidden className="flex flex-wrap gap-2">
      {["Tue 10:00", "Tue 14:00", "Wed 11:30"].map((t, i) => (
        <span key={t} className={`rounded-full px-3 py-1 text-xs font-bold ${i === 0 ? "bg-teal text-white" : "bg-white text-teal-deep dark:bg-[#12333F] dark:text-white"}`}>{t}</span>))}</div>) },
] as const;

export default function RefereeChoices({ onChoose, href = "/login" }: {
  onChoose?: (key: string) => void; href?: string }) {
  return (<div className="grid items-stretch gap-5 md:grid-cols-3">
    {CARDS.map((c) => (
      <article key={c.key} className="flex h-full flex-col rounded-xl2 bg-tint p-6 transition duration-200 hover:-translate-y-1 hover:shadow-[0_10px_28px_rgba(8,63,79,0.14)] dark:bg-[#0F2E3A]">
        <Icon d={c.icon} />
        <h3 className="mt-4 text-lg font-bold">{c.title}</h3>
        <p className="mt-1 text-sm text-muted dark:text-[#BFE6EF]">{c.copy}</p>
        <div className="mt-5">{c.visual}</div>
        <div className="mt-auto pt-6">
          {onChoose
            ? <button type="button" className="btn w-full" onClick={() => onChoose(c.key)}>{c.cta}</button>
            : <Link href={href} className="btn w-full">{c.cta}</Link>}
        </div>
      </article>))}
  </div>);
}
