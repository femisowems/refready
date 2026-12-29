"use client";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import InfoTip from "@/components/InfoTip";
import AvailabilitySelect from "@/components/AvailabilitySelect";
import { Shell } from "@/components/ui";
import { QUICK_QUESTIONS, WRITTEN_QUESTIONS } from "@/lib/questions";
import { parseAnswers } from "@/lib/packet-detail";
import { latestConsents, consentState, fmtWhen, fmtDay, REFEREE_CONSENT_LABEL,
  type ConsentRow, type BookingRow } from "@/lib/completion";

type Data = { auth?: { signedIn: boolean; email: string | null; matches: boolean; authorEmail: string }; candidate: string; employer: string; role: string; kind: string; editExpiresAt: string; editLocked?: string | null; version?: number;
  referee: { name: string; email: string; title?: string; company?: string; status: string };
  response: Record<string, unknown> | null; bookings?: BookingRow[]; consents?: ConsentRow[] };

export default function RefereeEditPage() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<Data | null>(null);
  const [state, setState] = useState<"loading" | "invalid" | "expired" | "ready" | "saved" | "revoked" | "withdrawn" | "deleted">("loading");
  const [style, setStyle] = useState<"quick" | "written">("quick");
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [fields, setFields] = useState<Record<string, string>>({});
  const [consents, setConsents] = useState<Record<string, boolean>>({});
  const [shareStatement, setShareStatement] = useState(false);
  const [sharePrivate, setSharePrivate] = useState(false);
  const [newLink, setNewLink] = useState("");
  const [confirm, setConfirm] = useState<"" | "revoke" | "withdraw" | "delete">("");
  const [msg, setMsg] = useState("");
  const tz = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone, []);

  useEffect(() => { fetch(`/api/referee-edit/${token}`).then(async (r) => {
    if (r.status === 410) return setState("expired");
    if (r.status === 403) { setMsg("This edit link is bound to the device that first opened it. Open your original invite link to email yourself a fresh one."); return setState("invalid"); }
    if (!r.ok) return setState("invalid");
    const d = await r.json() as Data; setData(d);
    const resp = (d.response ?? {}) as Record<string, unknown>;
    setStyle(resp.style === "written" ? "written" : "quick");
    if (resp.answers) { try { setAnswers(JSON.parse(String(resp.answers))); } catch {} }
    const f: Record<string, string> = {};
    for (const k of ["confirmedName","confirmedTitle","confirmedCompany","confirmedEmail","confirmedPhone",
      "preferredContact","availability","writtenStatement","privateFeedback","signatureName"])
      f[k] = String(resp[k] ?? "");
    if (!f.confirmedName) f.confirmedName = d.referee.name;
    if (!f.confirmedEmail) f.confirmedEmail = d.referee.email;
    setFields(f);
    setShareStatement(!!resp.shareStatement); setSharePrivate(!!resp.sharePrivateFeedback);
    const c: Record<string, boolean> = {};
    for (const row of latestConsents(d.consents)) c[row.scope] = row.granted && consentState(row) === "Active";
    setConsents(c);
    setState("ready");
  }); }, [token]);

  async function post(body: Record<string, unknown>) {
    const r = await fetch(`/api/referee-edit/${token}`, { method: "POST",
      headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setMsg(d.error ?? "Something went wrong."); return null; }
    setMsg(""); return d;
  }
  if (state === "loading") return <Shell><p className="mt-10 text-muted">Loading your receipt…</p></Shell>;
  if (state === "invalid") return <Shell><section className="card mx-auto mt-10 max-w-lg text-center"><h1 className="text-2xl font-bold">This link isn&apos;t valid</h1><p className="mt-2 text-muted">Check the receipt email we sent, or ask the candidate to help.</p></section></Shell>;
  if (state === "expired") return <Shell><section className="card mx-auto mt-10 max-w-lg text-center"><h1 className="text-2xl font-bold">This edit link has expired</h1><p className="mt-2 text-muted">Edit links last 30 days. Open your original reference invite link to email yourself a fresh one, or contact the candidate.</p></section></Shell>;
  if (!data) return null;
  if (state === "revoked") return <Shell><section className="card mx-auto mt-10 max-w-lg text-center"><h1 className="text-2xl font-bold">Edit link turned off</h1><p className="mt-2 text-muted">This link no longer works. Your reference itself is unchanged.</p></section></Shell>;
  if (state === "withdrawn") return <Shell><section className="card mx-auto mt-10 max-w-lg text-center"><h1 className="text-2xl font-bold">Consent withdrawn</h1><p className="mt-2 text-muted">{data.candidate} has been notified and future sharing is stopped. A packet already viewed can&apos;t be recalled.</p></section></Shell>;
  if (state === "deleted") return <Shell><section className="card mx-auto mt-10 max-w-lg text-center"><h1 className="text-2xl font-bold">Submission deleted</h1><p className="mt-2 text-muted">Your answers and consents are deleted, this link is off, and {data.candidate} was notified without any content.</p></section></Shell>;
  if (state === "saved") return (<Shell><section className="card mx-auto mt-10 max-w-lg text-center">
    <h1 className="text-2xl font-bold">Changes saved — thank you</h1>
    <p className="mt-2 text-muted">{data.candidate} has been notified. We emailed an updated receipt with a fresh edit link (the old one no longer works).</p>
    {newLink && <p className="mt-4"><a className="btn" href={newLink}>View your updated receipt</a></p>}
  </section></Shell>);

  const resp = (data.response ?? {}) as Record<string, unknown>;
  const rows = parseAnswers(String(resp.style ?? "quick"), String(resp.answers ?? ""));
  const consentRows = latestConsents(data.consents);
  return (<Shell><div className="mx-auto mt-6 max-w-3xl">
    <p className="pill">Your receipt · anyone with this link can view; sign in as the author to make changes</p>
    <h1 className="mt-3 break-words text-[1.75rem] font-bold leading-tight sm:text-3xl">Your reference for {data.candidate}</h1>
    <p className="mt-2 text-muted">{data.role} at {data.employer}
      {resp.submittedAt ? <> · submitted {fmtWhen(String(resp.submittedAt), String(resp.timezone ?? ""))}</> : null}
      {resp.updatedAt && resp.submittedAt && String(resp.updatedAt) !== String(resp.submittedAt)
        ? <> · last updated {fmtWhen(String(resp.updatedAt), String(resp.timezone ?? ""))}</> : null}
      {" "}· edit link expires {fmtDay(data.editExpiresAt)}.</p>
    {msg && <p role="alert" className="card mt-4 !bg-red-50 text-red-700">{msg}</p>}
    {data.auth && !data.auth.matches && <section className="card mt-4">
      <h2 className="font-bold">Sign in to make changes</h2>
      <p className="mt-1 text-sm text-muted">Anyone with this link can view the receipt. Editing, withdrawing consent,
      deleting, or turning off the link requires signing in as the author ({data.auth.authorEmail}).
      {data.auth.signedIn ? ` You're signed in as ${data.auth.email} — switch accounts to continue.` : ""}</p>
      <a className="btn mt-3 inline-flex" href={`/login?next=${encodeURIComponent(`/r/edit/${token}`)}`}>
        {data.auth.signedIn ? "Switch account" : "Sign in as the author"}</a></section>}
    {data.editLocked && <section className="card mt-4"><h2 className="font-bold">🔒 Edits locked{data.version ? ` · version ${data.version}` : ""}</h2>
      <p className="mt-1 text-sm text-muted">{data.editLocked}</p>
      <button type="button" className="btn-secondary mt-3" onClick={async () => {
        if (await post({ action: "request_unlock" })) setMsg("Unlock requested — the candidate was notified (no content shared).");
      }}>Request unlock</button></section>}

    <section className="card mt-6"><h2 className="text-lg font-bold">What you said <InfoTip label="About your receipt" text="Exactly what you submitted. Anyone with this link can view it; sign in as the author to change anything." /></h2>
      {rows.length ? <dl className="mt-3 space-y-3">{rows.map((r) => (
        <div key={r.question}><dt className="text-sm text-muted">{r.question}</dt>
        <dd className="break-words font-medium">{r.answer}</dd></div>))}</dl>
      : <p className="mt-2 text-sm text-muted">No answers recorded.</p>}
      {resp.writtenStatement ? <div className="mt-4"><p className="text-sm text-muted">Written statement ({resp.shareStatement ? "shared in packet" : "kept out of packet"})</p>
        <p className="break-words font-medium">{String(resp.writtenStatement)}</p></div> : null}
      {resp.privateFeedback ? <div className="mt-4"><p className="text-sm text-muted">Private feedback ({resp.sharePrivateFeedback ? "you allowed it in the packet" : "🔒 only the candidate sees it"})</p>
        <p className="break-words font-medium">{String(resp.privateFeedback)}</p></div> : null}
      {consentRows.length ? <div className="mt-4"><p className="text-sm text-muted">Consent on record</p>
        <ul className="mt-1 space-y-1 text-sm">{consentRows.map((c) => (
          <li key={c.scope}>{consentState(c) === "Active" ? "✓ " : ""}{REFEREE_CONSENT_LABEL[c.scope] ?? c.scope}
            <span className="text-muted"> — {consentState(c)}{c.expiresAt && consentState(c) === "Active" ? `, expires ${fmtDay(c.expiresAt)}` : ""}</span></li>))}</ul></div> : null}
    </section>

    <form className="mt-6 space-y-6" onSubmit={async (e) => { e.preventDefault();
        const d = await post({ action: "update", style, answers, ...fields, timezone: tz,
          shareStatement, sharePrivateFeedback: sharePrivate, consents });
        if (d) { setNewLink(d.editLink ?? ""); setState("saved"); } }}>
      <section className="card space-y-4"><h2 className="text-lg font-bold">Make changes <InfoTip label="About editing" text="Edits lock 14 days after submitting or once the employer viewed the packet. Every version is logged." /></h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {[["confirmedName","Full name","e.g. Jordan Ellis","name","name"],["confirmedTitle","Current title","e.g. Engineering Manager","text","organization-title"],["confirmedCompany","Company","e.g. Northwind Health","text","organization"],
            ["confirmedEmail","Best email","name@company.com","email","email"],["confirmedPhone","Best phone","e.g. 416-555-0100","tel","tel"]].map(([k, label, ph, type, auto]) => (
            <div key={k}><label className="label" htmlFor={k}>{label}</label>
            <input id={k} className="input" placeholder={ph} type={type === "name" ? "text" : type} autoComplete={auto} inputMode={type === "email" ? "email" : type === "tel" ? "tel" : undefined} value={fields[k] ?? ""} required={k === "confirmedName" || k === "confirmedEmail"}
              onChange={(e) => setFields({ ...fields, [k]: e.target.value })} /></div>))}
        </div>
        <AvailabilitySelect value={fields.availability ?? ""} onChange={(v) => setFields({ ...fields, availability: v })} />
        <div><label className="label" htmlFor="preferredContact">Preferred contact</label>
        <select id="preferredContact" className="input" value={fields.preferredContact || "phone"}
          onChange={(e) => setFields({ ...fields, preferredContact: e.target.value })}>
          <option value="phone">Phone first</option><option value="email">Email first</option></select></div>
      </section>

      <section className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-bold">Your answers</h2>
        <div className="grid w-full grid-cols-2 gap-2 sm:w-auto" role="group" aria-label="Form style">
          <button type="button" onClick={() => setStyle("quick")} className={style === "quick" ? "btn !py-2" : "btn-secondary !py-2"}>Quick taps</button>
          <button type="button" onClick={() => setStyle("written")} className={style === "written" ? "btn !py-2" : "btn-secondary !py-2"}>Short &amp; written</button>
        </div></div>
        {style === "quick" ? QUICK_QUESTIONS.map((q) => (
          <div key={q.id}><p className="label">{q.q}</p>
            {"options" in q && q.options ? <div className="flex flex-wrap gap-2">{q.options.map((o) => {
              const selected = q.type === "chips" ? Array.isArray(answers[q.id]) && (answers[q.id] as string[]).includes(o) : answers[q.id] === o;
              return <button key={o} type="button" aria-pressed={!!selected} onClick={() => {
                if (q.type === "chips") { const cur = Array.isArray(answers[q.id]) ? [...(answers[q.id] as string[])] : [];
                  setAnswers({ ...answers, [q.id]: cur.includes(o) ? cur.filter((x) => x !== o) : [...cur, o].slice(0, 3) }); }
                else setAnswers({ ...answers, [q.id]: o }); }}
                className={`rounded-full px-4 py-2 font-semibold min-h-[44px] ${selected ? "bg-teal text-white" : "bg-tint text-teal-deep dark:bg-[#12333F] dark:text-white"}`}>{o}</button>; })}</div>
            : q.type === "yesno" ? <div className="flex gap-2">{["Yes", "No"].map((o) => (
                <button key={o} type="button" aria-pressed={answers[q.id] === o}
                  onClick={() => setAnswers({ ...answers, [q.id]: o })}
                  className={`rounded-full px-5 py-2 font-semibold min-h-[44px] ${answers[q.id] === o ? "bg-teal text-white" : "bg-tint text-teal-deep dark:bg-[#12333F] dark:text-white"}`}>{o}</button>))}</div>
            : <input className="input" aria-label={q.q} placeholder="A sentence or two is plenty…" value={String(answers[q.id] ?? "")}
                onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })} />}
          </div>))
        : WRITTEN_QUESTIONS.map((q) => (
          <div key={q.id}><label className="label" htmlFor={q.id}>{q.q}</label>
          <p className="mb-1 text-sm text-muted">{q.hint}</p>
          <textarea id={q.id} rows={4} className="input" placeholder="Write it like you'd say it on the call…" value={String(answers[q.id] ?? "")}
            onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })} /></div>))}
        <div><label className="label" htmlFor="writtenStatement">Written statement (optional)</label>
        <textarea id="writtenStatement" rows={3} className="input" placeholder="e.g. I'd happily work with them again — a reliable, thoughtful teammate." value={fields.writtenStatement ?? ""}
          onChange={(e) => setFields({ ...fields, writtenStatement: e.target.value })} />
        <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={shareStatement} onChange={(e) => setShareStatement(e.target.checked)} /> Share this statement in the packet</label></div>
        {(data.kind === "self_request" || !!resp.privateFeedback) && (
        <div><label className="label" htmlFor="privateFeedback">Private feedback for {data.candidate} — they asked for this and WILL read it; employers never see it unless you opt in below</label>
        <textarea id="privateFeedback" rows={3} className="input" placeholder="e.g. One thing to keep building: sharing progress earlier." value={fields.privateFeedback ?? ""}
          onChange={(e) => setFields({ ...fields, privateFeedback: e.target.value })} />
        <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={sharePrivate} onChange={(e) => setSharePrivate(e.target.checked)} /> Also allow this feedback in the employer packet</label></div>)}
      </section>

      <section className="card space-y-3"><h2 className="text-lg font-bold">Re-confirm consent <InfoTip label="About consent" text="Saving re-confirms exactly what may be shared, with whom, and whether the candidate may read it (public option, off by default)." /></h2>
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
        <button className="btn w-full" type="submit">Save changes</button>
        <p className="text-sm text-muted">Saving notifies {data.candidate}, keeps your original submission date, and emails you an updated receipt with a fresh edit link.</p>
      </section>
    </form>

    <section className="card mt-6"><h2 className="text-lg font-bold">Link &amp; consent controls <InfoTip label="About link controls" text="Turn off this edit link, withdraw consent, or delete your submission entirely. Sign-in as the author is required." /></h2>
      <p className="mt-1 text-sm text-muted">Anyone with this link can edit your submission — keep it private.</p>
      {confirm === "" && <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <button type="button" className="btn-secondary" onClick={() => setConfirm("revoke")}>Turn off this edit link</button>
        <button type="button" className="btn-secondary" onClick={() => setConfirm("withdraw")}>Withdraw consent</button>
        <button type="button" className="btn-secondary" onClick={() => setConfirm("delete")}>Delete my submission</button></div>}
      {confirm === "revoke" && <div className="mt-3 text-sm"><p>Turn this link off? Your reference stays as-is; you&apos;d need a fresh link to edit again.</p>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <button type="button" className="btn" onClick={async () => { if (await post({ action: "revoke_link" })) setState("revoked"); }}>Yes, turn it off</button>
        <button type="button" className="btn-secondary" onClick={() => setConfirm("")}>Keep it</button></div></div>}
      {confirm === "withdraw" && <div className="mt-3 text-sm"><p>Withdraw consent? Future sharing stops and {data.candidate} is notified. A packet already viewed can&apos;t be recalled.</p>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <button type="button" className="btn" onClick={async () => { if (await post({ action: "withdraw_consent" })) setState("withdrawn"); }}>Yes, withdraw consent</button>
        <button type="button" className="btn-secondary" onClick={() => setConfirm("")}>Keep my consent</button></div></div>}
      {confirm === "delete" && <div className="mt-3 text-sm"><p><strong>Delete everything?</strong> Your answers, statement and consents are permanently deleted and {data.candidate} is notified (no content). This cannot be undone.</p>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <button type="button" className="btn" onClick={async () => { if (await post({ action: "delete_submission" })) setState("deleted"); }}>Yes, delete my submission</button>
        <button type="button" className="btn-secondary" onClick={() => setConfirm("")}>Keep it</button></div></div>}
      <p className="mt-4 text-sm text-muted">Questions? <Link className="font-semibold text-teal underline" href="/contact">Contact us</Link> ·{" "}
        <Link className="font-semibold text-teal underline" href="/">Build your own packet — free while in beta</Link></p>
    </section>
  </div></Shell>);
}
