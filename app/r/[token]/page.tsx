"use client";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { Shell } from "@/components/ui";
import { QUICK_QUESTIONS, WRITTEN_QUESTIONS } from "@/lib/questions";
import RefereeChoices from "@/components/RefereeChoices";
import Link from "next/link";
import AvailabilitySelect from "@/components/AvailabilitySelect";
import { DECLINE_REASONS } from "@/lib/form-options";
import { latestConsents, consentState, countAnswers, upcomingBookings, fmtWhen, fmtDay,
  REFEREE_CONSENT_LABEL, type ConsentRow, type BookingRow } from "@/lib/completion";

type ResponseRow = { style?: string; answers?: string; confirmedName?: string | null; confirmedTitle?: string | null;
  confirmedCompany?: string | null; confirmedEmail?: string | null; confirmedPhone?: string | null;
  preferredContact?: string | null; timezone?: string | null; availability?: string | null;
  writtenStatement?: string | null; shareStatement?: boolean; privateFeedback?: string | null;
  sharePrivateFeedback?: boolean; wouldWorkAgain?: string | null; signatureName?: string | null;
  submittedAt?: string | null } | null;
type Data = { candidate: string; employer: string; role: string; kind: string; deadline?: string | null; customQuestions?: string[];
  referee: { name: string; email: string; title?: string; company?: string; status: string };
  response?: ResponseRow; bookings?: BookingRow[]; consents?: ConsentRow[] };
export default function RefereePage() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<Data | null>(null);
  const [state, setState] = useState<"loading" | "invalid" | "expired" | "choose" | "form" | "book" | "done" | "declined">("loading");
  const [style, setStyle] = useState<"quick" | "written">("quick");
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [fields, setFields] = useState<Record<string, string>>({});
  const [consents, setConsents] = useState<Record<string, boolean>>({});
  const [shareStatement, setShareStatement] = useState(false);
  const [sharePrivate, setSharePrivate] = useState(false);
  const [bookingKind, setBookingKind] = useState<"fill_together" | "employer_call">("fill_together");
  const [slot, setSlot] = useState("");
  const [msg, setMsg] = useState("");
  const [editLink, setEditLink] = useState("");
  const [receiptMsg, setReceiptMsg] = useState("");
  const [showDecline, setShowDecline] = useState(false);
  const [declineReason, setDeclineReason] = useState("");
  const [candidatePresent, setCandidatePresent] = useState(false);
  const tz = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone, []);

  async function refresh(): Promise<Data | null> {
    const r = await fetch(`/api/referee/${token}`).catch(() => null);
    if (!r) return null;
    if (r.status === 410) { setState("expired"); return null; }
    if (!r.ok) { setState("invalid"); return null; }
    const d = await r.json() as Data; setData(d); return d;
  }
  useEffect(() => { refresh().then((d) => { if (!d) return;
    setFields({ confirmedName: d.referee.name ?? "", confirmedEmail: d.referee.email ?? "",
      confirmedTitle: d.referee.title ?? "", confirmedCompany: d.referee.company ?? "" });
    if (d.response?.answers) { try { setAnswers(JSON.parse(String(d.response.answers))); } catch {} }
    setState(d.referee.status === "declined" ? "declined" : d.referee.status === "completed" ? "done" : "choose");
  }); }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  async function post(body: Record<string, unknown>) {
    const r = await fetch(`/api/referee/${token}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setMsg(d.error ?? "Something went wrong."); return false; }
    setMsg(""); return d;
  }
  const payload = () => ({ style, answers, ...fields, timezone: tz, shareStatement, sharePrivateFeedback: sharePrivate, consents });
  async function autosave(nextAnswers = answers, nextFields = fields) {
    await post({ action: "autosave", style, answers: nextAnswers, ...nextFields, timezone: tz });
  }
  if (state === "loading") return <Shell><p className="mt-10 text-muted">Loading your reference link…</p></Shell>;
  if (state === "invalid") return <Shell><section className="card mx-auto mt-10 max-w-lg text-center"><h1 className="text-2xl font-bold">This link isn&apos;t valid</h1><p className="mt-2 text-muted">Check the link from your email, or ask the candidate to resend it.</p></section></Shell>;
  if (state === "expired") return <Shell><section className="card mx-auto mt-10 max-w-lg text-center"><h1 className="text-2xl font-bold">This link has expired</h1><p className="mt-2 text-muted">Ask the candidate for a fresh link — it takes them one tap.</p></section></Shell>;
  if (!data) return null;
  if (state === "declined") return <Shell><section className="card mx-auto mt-10 max-w-lg text-center"><h1 className="text-2xl font-bold">Thanks for letting them know</h1><p className="mt-2 text-muted">{data.candidate} has been notified and can activate a backup. No hard feelings.</p></section></Shell>;
  if (state === "done") {
    const resp = data.response ?? null;
    const completed = data.referee.status === "completed" || !!resp?.submittedAt;
    const consents = latestConsents(data.consents);
    const calls = upcomingBookings(data.bookings);
    const nAnswers = countAnswers(resp?.answers);
    const Row = ({ k, v }: { k: string; v: React.ReactNode }) => (
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-1.5">
        <dt className="text-sm text-muted">{k}</dt><dd className="min-w-0 break-words text-right text-sm font-medium">{v}</dd></div>);
    const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
      <section className="card min-w-0"><h2 className="text-base font-bold">{title}</h2><div className="mt-2">{children}</div></section>);
    return (<Shell><div className="mx-auto mt-6 max-w-3xl">
      <section className="card text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-tint text-teal dark:bg-[#12333F]" aria-hidden>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M4 12.5l5 5L20 6.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/></svg></span>
        <h1 className="mt-3 text-2xl font-bold">{completed ? "You're all set — thank you" : "Call booked — thank you"}</h1>
        <p className="mx-auto mt-2 max-w-xl text-muted">
          {completed
            ? <>Your reference for <strong className="text-ink dark:text-white">{data.candidate}</strong> ({data.role} at {data.employer}) is complete{resp?.submittedAt ? <> — submitted {fmtWhen(resp.submittedAt, resp.timezone)}</> : ""}.</>
            : <>Your call about <strong className="text-ink dark:text-white">{data.candidate}</strong> ({data.role} at {data.employer}) is booked. Nothing else is needed from you right now.</>}
        </p>
        <p className="mt-3"><span className="pill">{completed ? "Reference complete" : "Call booked"}</span></p>
      </section>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <Section title="What you submitted">
          {completed && resp ? <dl>
            <Row k="Form style" v={resp.style === "written" ? "Short & written" : "Quick taps"} />
            <Row k="Answers" v={nAnswers ? `${nAnswers} answered` : "—"} />
            <Row k="Would work together again" v={resp.wouldWorkAgain || "Not stated"} />
            <Row k="Written statement" v={resp.writtenStatement ? (resp.shareStatement ? "Shared in packet" : "Kept out of packet") : "None added"} />
            {resp.privateFeedback ? <Row k="Private feedback" v={resp.sharePrivateFeedback ? "You allowed it in the packet" : "🔒 Only the candidate sees it"} /> : null}
            <Row k="Signed" v={resp.signatureName || "—"} />
          </dl> : <p className="text-sm text-muted">No form submitted yet — you chose a call instead. You can still use this link later if you&apos;d rather write it.</p>}
        </Section>

        <Section title="How they'll reach you">
          <dl>
            <Row k="Listed as" v={[resp?.confirmedName || data.referee.name, resp?.confirmedTitle || data.referee.title, resp?.confirmedCompany || data.referee.company].filter(Boolean).join(", ") || "—"} />
            <Row k="Email" v={resp?.confirmedEmail || data.referee.email} />
            <Row k="Phone" v={resp?.confirmedPhone || "Not shared"} />
            <Row k="Preferred contact" v={resp?.preferredContact === "email" ? "Email first" : resp?.preferredContact === "phone" ? "Phone first" : "Not stated"} />
            <Row k="Timezone" v={resp?.timezone || "Not stated"} />
            <Row k="Availability" v={resp?.availability || "Not stated"} />
          </dl>
        </Section>

        <Section title="Consent you gave">
          {consents.length ? <ul className="space-y-2.5">{consents.map((c) => { const s = consentState(c); return (
            <li key={c.scope} className="text-sm">
              <span className="font-medium">{s === "Active" ? "✓ " : ""}{REFEREE_CONSENT_LABEL[c.scope] ?? c.scope}</span>
              <span className="block text-muted">{s}{c.granted ? ` · given ${fmtDay(c.grantedAt)}` : ""}{c.expiresAt && s === "Active" ? ` · expires ${fmtDay(c.expiresAt)}` : ""}{c.revokedAt ? ` · revoked ${fmtDay(c.revokedAt)}` : ""}</span>
            </li>); })}</ul>
          : <p className="text-sm text-muted">No consent recorded yet. You&apos;ll confirm exactly what can be shared before anything goes to {data.employer}.</p>}
        </Section>

        <Section title="Booked call">
          {calls.length ? <ul className="space-y-3">{calls.map((b, i) => (
            <li key={i} className="text-sm">
              <span className="font-medium">📅 {b.kind === "fill_together" ? "Fill-it-together call" : "Employer call"}</span>
              <span className="block text-muted">{fmtWhen(b.startsAt, b.timezone)}{b.durationMin ? ` · about ${b.durationMin} minutes` : ""}</span>
              <span className="block text-muted">{b.kind === "fill_together" ? `${data.candidate} will type while you talk — you review and sign at the end.` : `${data.employer} may ask how you worked together and for a specific example.`}</span>
            </li>))}</ul>
          : <p className="text-sm text-muted">No call booked. {consents.some((c) => c.scope === "employer_contact" && consentState(c) === "Active")
              ? `${data.employer} may still reach out for a short call, per your consent above.`
              : "Nobody will call you about this reference."}</p>}
        </Section>
      </div>

      <section className="card mt-5"><h2 className="text-base font-bold">What happens next</h2>
        <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-muted">
          <li>{data.candidate} has been notified{completed ? " that your reference is complete" : " about the call"}.</li>
          <li>{data.employer} only sees what you consented to share, through an expiring link — nothing else.</li>
          <li>{calls.length ? "Keep the call time above; if it stops working, let the candidate know and they can rebook." : "If the employer wants to talk, they'll use the contact details and availability above."}</li>
        </ol>
        <p className="mt-3 text-sm text-muted">Changed your mind? You can withdraw consent anytime by contacting {data.candidate} directly, or via our <Link className="font-semibold text-teal underline" href="/contact">contact page</Link>. Withdrawing stops future sharing; it can&apos;t recall a packet already viewed.</p>
      </section>

      {completed && <section className="card mt-5 text-center"><h2 className="text-base font-bold">Your receipt &amp; edit link</h2>
        <p className="mx-auto mt-1 max-w-xl text-sm text-muted">We emailed your receipt with a secure link to view exactly what you said. The link expires in 30 days; keep it private. To make changes, sign in with your email first.</p>
        {editLink
          ? <p className="mt-3"><a className="btn" href={editLink}>View what you said / make changes</a></p>
          : <p className="mt-3"><button type="button" className="btn-secondary" onClick={async () => {
              const d = await post({ action: "request_edit_link" });
              if (d) setReceiptMsg(`Fresh receipt and edit link emailed to ${d.emailedTo}. Any older edit link no longer works.`);
            }}>Email me a fresh receipt &amp; edit link</button></p>}
        {receiptMsg && <p role="status" className="mt-2 text-sm text-muted">{receiptMsg}</p>}
        {msg && <p role="alert" className="mt-2 text-sm text-red-700">{msg}</p>}
      </section>}

      <p className="mt-6 text-center text-sm text-muted">Need references of your own one day?{" "}
        <Link className="inline-flex min-h-[44px] items-center font-semibold text-teal underline" href="/">Build your own packet — free while in beta</Link></p>
    </div></Shell>);
  }

  const slots = [1, 2, 3].flatMap((d) => [10, 14].map((h) => { const dt = new Date(); dt.setDate(dt.getDate() + d); dt.setHours(h, 0, 0, 0); return dt; }));
  return (<Shell><section className="mx-auto mt-6 max-w-4xl">
    <p className="pill">Secure link · about 5 minutes</p>
    <h1 className="mt-3 break-words text-[1.75rem] font-bold leading-tight sm:text-3xl">{data.candidate} asked you to be a reference</h1>
    <p className="mt-2 text-muted">For {data.role} at {data.employer}. You choose what contact details to share, with whom, and for how long. {data.candidate} does NOT see your answers unless you tick the public option below; {data.employer} only sees what you consent to share.</p>
    {msg && <p role="alert" className="card mt-4 !bg-red-50 text-red-700">{msg}</p>}

    {state === "choose" && (<div className="mt-6">
      <RefereeChoices onChoose={(key) => {
        if (key === "solo") setState("form");
        else { setBookingKind(key === "together" ? "fill_together" : "employer_call"); setState("book"); }
      }} />
      {!showDecline
        ? <button className="btn-secondary mt-5 w-full sm:w-auto" onClick={() => setShowDecline(true)}>I can&apos;t do this</button>
        : <section className="card mt-5 space-y-3" aria-label="Decline this reference">
            <h2 className="text-lg font-bold">No problem — want to say why? <span className="text-sm font-medium text-muted">(optional)</span></h2>
            <p className="text-sm text-muted">A short reason helps {data.candidate} activate a backup in time. Tap one, or write your own below.</p>
            <div className="flex flex-wrap gap-2">{DECLINE_REASONS.map((r) => (
              <button key={r} type="button" aria-pressed={declineReason === r}
                onClick={() => setDeclineReason(declineReason === r ? "" : r)}
                className={`rounded-full px-4 py-2 text-sm font-semibold min-h-[44px] ${declineReason === r ? "bg-teal text-white" : "bg-tint text-teal-deep dark:bg-[#12333F] dark:text-white"}`}>{r}</button>))}</div>
            <div><label className="label" htmlFor="declineReason">Anything else? (optional)</label>
            <textarea id="declineReason" rows={3} className="input" value={declineReason}
              placeholder="A sentence is plenty — or leave this blank."
              onChange={(e) => setDeclineReason(e.target.value)} /></div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <button className="btn w-full sm:w-auto" onClick={async () => {
                if (await post({ action: "decline", declineReason: declineReason.trim() || undefined })) setState("declined");
              }}>Send decline</button>
              <button className="btn-secondary w-full sm:w-auto" onClick={() => setShowDecline(false)}>Back</button>
            </div>
          </section>}
    </div>)}

    {state === "book" && (<div className="card mt-6 space-y-4">
      <h2 className="text-xl font-bold">{bookingKind === "fill_together" ? "Book a fill-it-together call" : "Book the employer call"}</h2>
      <p className="text-sm text-muted">Times shown in your timezone ({tz}). About 15 minutes.</p>
      {bookingKind === "fill_together" && <div className="rounded-xl bg-tint p-3 text-sm dark:bg-[#12333F]">
        <p><strong>Confidential by default:</strong> a recruiter/People Ops scribe types while you talk. {data.candidate} cannot co-fill or read your answers.</p>
        <label className="mt-2 flex items-start gap-3"><input type="checkbox" className="mt-0.5 h-5 w-5" checked={candidatePresent}
          onChange={(e) => setCandidatePresent(e.target.checked)} />
          <span>Optional: I explicitly consent to {data.candidate} being present on this call and hearing my answers.</span></label></div>}
      <div className="grid gap-2 sm:grid-cols-2">{slots.map((dt) => (
        <button key={dt.toISOString()} type="button" onClick={() => setSlot(dt.toISOString())}
          className={`rounded-xl px-4 py-3 text-left font-semibold min-h-[44px] ${slot === dt.toISOString() ? "bg-teal text-white" : "bg-tint text-teal-deep dark:bg-[#12333F] dark:text-white"}`}>
          {dt.toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</button>))}</div>
      <div className="flex flex-col gap-2 sm:flex-row"><button className="btn w-full sm:w-auto" disabled={!slot} onClick={async () => {
        if (await post({ action: "book", bookingKind, startsAt: slot, timezone: tz, candidatePresent })) { await refresh(); setState("done"); } }}>Confirm booking</button>
      <button className="btn-secondary w-full sm:w-auto" onClick={() => setState("choose")}>Back</button></div>
    </div>)}

    {state === "form" && (<form className="mt-6 space-y-6" onSubmit={async (e) => { e.preventDefault();
        const d = await post({ action: "submit", ...payload() });
        if (d) { if (d.editLink) setEditLink(d.editLink); await refresh(); setState("done"); } }}>
      <section className="card space-y-4"><h2 className="text-xl font-bold">Your details, exactly as {data.employer} should list them</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {[["confirmedName","Full name","e.g. Jordan Ellis","name","name"],["confirmedTitle","Current title","e.g. Engineering Manager","text","organization-title"],["confirmedCompany","Company","e.g. Northwind Health","text","organization"],["confirmedEmail","Best email","name@company.com","email","email"],["confirmedPhone","Best phone","e.g. 416-555-0100","tel","tel"]].map(([k, label, ph, type, auto]) => (
            <div key={k}><label className="label" htmlFor={k}>{label}</label>
            <input id={k} className="input" placeholder={ph} type={type === "name" ? "text" : type} autoComplete={auto} inputMode={type === "email" ? "email" : type === "tel" ? "tel" : undefined} value={fields[k] ?? ""} required={k === "confirmedName" || k === "confirmedEmail"}
              onChange={(e) => { const f = { ...fields, [k]: e.target.value }; setFields(f); }} onBlur={() => autosave()} /></div>))}
        </div>
        <AvailabilitySelect value={fields.availability ?? ""} onChange={(v) => setFields({ ...fields, availability: v })} onBlur={() => autosave()} />
        <div><label className="label" htmlFor="preferredContact">Preferred contact</label>
        <select id="preferredContact" className="input" value={fields.preferredContact ?? "phone"}
          onChange={(e) => setFields({ ...fields, preferredContact: e.target.value })}>
          <option value="phone">Phone first</option><option value="email">Email first</option></select></div>
      </section>

      <section className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-bold">Your reference</h2>
        <div className="grid w-full grid-cols-2 gap-2 sm:w-auto" role="group" aria-label="Form style">
          <button type="button" onClick={() => setStyle("quick")} className={style === "quick" ? "btn !py-2" : "btn-secondary !py-2"}>Quick taps</button>
          <button type="button" onClick={() => setStyle("written")} className={style === "written" ? "btn !py-2" : "btn-secondary !py-2"}>Short &amp; written</button>
        </div></div>
        <p className="text-sm text-muted">Both take about 5 minutes and produce the same packet. Switching keeps your answers. Autosaves as you go. Be honest and job-related — balanced, specific references help most. The candidate cannot read this unless you tick the public option, so there is no need to soften or inflate.</p>
        {style === "quick" ? QUICK_QUESTIONS.map((q) => (
          <div key={q.id}><p className="label">{q.q}</p>
            {"options" in q && q.options ? <div className="flex flex-wrap gap-2">{q.options.map((o) => {
              const selected = q.type === "chips" ? Array.isArray(answers[q.id]) && (answers[q.id] as string[]).includes(o) : answers[q.id] === o;
              return <button key={o} type="button" aria-pressed={!!selected} onClick={() => {
                let next: Record<string, unknown>;
                if (q.type === "chips") { const cur = Array.isArray(answers[q.id]) ? [...(answers[q.id] as string[])] : [];
                  next = { ...answers, [q.id]: cur.includes(o) ? cur.filter((x) => x !== o) : [...cur, o].slice(0, 3) }; }
                else next = { ...answers, [q.id]: o };
                setAnswers(next); autosave(next); }}
                className={`rounded-full px-4 py-2 font-semibold min-h-[44px] ${selected ? "bg-teal text-white" : "bg-tint text-teal-deep dark:bg-[#12333F] dark:text-white"}`}>{o}</button>; })}</div>
            : q.type === "yesno" ? <div className="flex gap-2">{["Yes", "No"].map((o) => (
                <button key={o} type="button" aria-pressed={answers[q.id] === o} onClick={() => { const n = { ...answers, [q.id]: o }; setAnswers(n); autosave(n); }}
                  className={`rounded-full px-5 py-2 font-semibold min-h-[44px] ${answers[q.id] === o ? "bg-teal text-white" : "bg-tint text-teal-deep dark:bg-[#12333F] dark:text-white"}`}>{o}</button>))}</div>
            : <input className="input" aria-label={q.q} placeholder="A sentence or two is plenty…" value={String(answers[q.id] ?? "")} onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })} onBlur={() => autosave()} />}
          </div>))
        : WRITTEN_QUESTIONS.map((q) => (
          <div key={q.id}><label className="label" htmlFor={q.id}>{q.q}</label>
          <p className="mb-1 text-sm text-muted">{q.hint}</p>
          <textarea id={q.id} rows={4} className="input" placeholder="Write it like you'd say it on the call…" value={String(answers[q.id] ?? "")}
            onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })} onBlur={() => autosave()} /></div>))}
        {(data.customQuestions ?? []).map((q, i) => (
          <div key={i}><label className="label" htmlFor={`custom_${i}`}>{q} <span className="text-muted">(asked by {data.employer})</span></label>
          <textarea id={`custom_${i}`} rows={3} className="input" placeholder="A sentence or two is plenty…" value={String(answers[`custom_${i}`] ?? "")}
            onChange={(e) => setAnswers({ ...answers, [`custom_${i}`]: e.target.value, _customQuestions: data.customQuestions })}
            onBlur={() => autosave()} /></div>))}
        <div><label className="label" htmlFor="linkedinUrl">LinkedIn / company profile URL (optional)</label>
          <input id="linkedinUrl" className="input" type="url" inputMode="url" autoComplete="url" placeholder="e.g. https://www.linkedin.com/in/your-name"
            value={String(answers.linkedinUrl ?? "")}
            onChange={(e) => setAnswers({ ...answers, linkedinUrl: e.target.value })} onBlur={() => autosave()} />
          <p className="mt-1 text-sm text-muted">Helps the employer confirm who you are. Personal email? A profile link helps — we label verification honestly, never as ID-checked.</p></div>
        <div><label className="label" htmlFor="writtenStatement">Written statement (optional)</label>
        <textarea id="writtenStatement" rows={3} className="input" placeholder="e.g. I'd happily work with them again — a reliable, thoughtful teammate." value={fields.writtenStatement ?? ""}
          onChange={(e) => setFields({ ...fields, writtenStatement: e.target.value })} onBlur={() => autosave()} />
        <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={shareStatement} onChange={(e) => setShareStatement(e.target.checked)} /> Share this statement in the packet</label></div>
        {data.kind === "self_request" && (<div><label className="label" htmlFor="privateFeedback">Private feedback for {data.candidate} — they asked for this and WILL read it; employers never see it unless you opt in below</label>
        <textarea id="privateFeedback" rows={3} className="input" placeholder="e.g. One thing to keep building: sharing progress earlier." value={fields.privateFeedback ?? ""}
          onChange={(e) => setFields({ ...fields, privateFeedback: e.target.value })} onBlur={() => autosave()} />
        <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={sharePrivate} onChange={(e) => setSharePrivate(e.target.checked)} /> Also allow this feedback in the employer packet</label></div>)}
      </section>

      <section className="card space-y-3"><h2 className="text-xl font-bold">Consent</h2>
        {([["be_reference", `I agree to be a professional reference for ${data.candidate} for ${data.role} at ${data.employer}.`],
           ["share_contact", `${data.candidate} may share my name, title, company, email, and phone with ${data.employer} through an expiring RefReady packet.`],
           ["employer_contact", `${data.employer} may contact me for a short reference call (10–15 minutes).`],
           ["keep_on_bench", `Optional: keep my confirmed details on ${data.candidate}'s bench for future roles — ask me again before sharing.`],
           ["public_to_candidate", `Public feedback/reference — the person this is about may read this. (Off by default: ${data.candidate} cannot read your answers, statement, or would-work-again.)`]] as const).map(([k, label]) => (
          <label key={k} className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-0.5 h-5 w-5" checked={!!consents[k]}
            onChange={(e) => setConsents({ ...consents, [k]: e.target.checked })} /><span>{label}</span></label>))}
        <div><label className="label" htmlFor="signatureName">Type your name to sign</label>
        <input id="signatureName" className="input" required placeholder="Type your full name" autoComplete="name" value={fields.signatureName ?? ""}
          onChange={(e) => setFields({ ...fields, signatureName: e.target.value })} /></div>
        <button className="btn w-full" type="submit">Submit reference</button>
        <button type="button" className="btn-secondary w-full sm:w-auto" onClick={() => setState("choose")}>Back to choices</button>
      </section>
    </form>)}
  </section></Shell>);
}
