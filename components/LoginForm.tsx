"use client";
import { useState } from "react";

export function LoginForm({ googleEnabled, error, next }: { googleEnabled: boolean; error?: string; next?: string }) {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [devLink, setDevLink] = useState("");
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState("");

  async function requestLink() {
    setSending(true); setMsg(""); setDevLink("");
    try {
      const res = await fetch("/api/auth/request", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, next }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setMsg(data.error ?? "Something went wrong. Try again."); return; }
      setSentTo(email.trim());
      if (data.devLink) setDevLink(data.devLink);
    } catch {
      setMsg("Could not send the link. Check your connection and try again.");
    } finally { setSending(false); }
  }
  async function submit(e: React.FormEvent) { e.preventDefault(); await requestLink(); }

  return (<>
    {error === "google" && <p role="alert" className="mt-4 rounded-xl bg-tint p-3 text-sm dark:bg-[#12333F]">Google sign-in didn&apos;t complete. Try again, or use the email link below.</p>}
    {error === "expired" && <p role="alert" className="mt-4 rounded-xl bg-tint p-3 text-sm dark:bg-[#12333F]">That sign-in link expired or was already used. Request a fresh one below — links last 30 minutes.</p>}
    {googleEnabled ? (
      <a href={`/api/auth/google${next ? `?next=${encodeURIComponent(next)}` : ""}`}
        className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-3 rounded-full border border-[#C9DCE2] bg-white px-5 py-3 font-semibold text-ink shadow-[0_2px_10px_rgba(8,63,79,0.10)] transition hover:shadow-[0_4px_16px_rgba(8,63,79,0.16)] focus:outline-none focus-visible:ring-2 focus-visible:ring-teal dark:border-[#2A4A55] dark:bg-[#12333F] dark:text-[#E6F4F7]"
        aria-label="Continue with Google">
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>
        Continue with Google
      </a>
    ) : (
      <p className="mt-6 text-sm text-muted">Google sign-in is built but not configured on this deployment yet — email link below works today.</p>
    )}
    <div className="my-6 flex items-center gap-3 text-sm text-muted" aria-hidden><span className="h-px flex-1 bg-tint dark:bg-[#12333F]" />or<span className="h-px flex-1 bg-tint dark:bg-[#12333F]" /></div>
    {sentTo ? (
      <div role="status" className="rounded-xl bg-tint p-4 dark:bg-[#12333F]">
        <p className="font-head text-lg font-bold"><span aria-hidden>✓ </span>Check your email</p>
        <p className="mt-1 text-sm text-muted">We sent a sign-in link to <strong className="text-ink dark:text-[#E6F4F7]">{sentTo}</strong>. It expires in 30 minutes and can be used once. No email after a minute? Check spam or promotions.</p>
        {devLink && <p className="mt-3 rounded-xl bg-white p-3 text-sm dark:bg-[#102A33]">Dev mode (email not configured): <a className="font-semibold text-teal underline" href={devLink}>open your magic link</a></p>}
        {msg && <p role="alert" className="mt-3 text-sm font-medium">{msg}</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" disabled={sending} onClick={requestLink} className="btn-secondary min-h-[44px] disabled:opacity-60">{sending ? "Sending…" : "Resend link"}</button>
          <button type="button" onClick={() => { setSentTo(""); setMsg(""); setDevLink(""); }} className="btn-secondary min-h-[44px]">Use a different email</button>
        </div>
      </div>
    ) : (
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" type="email" inputMode="email" required className="input min-h-[48px] text-base" value={email}
            onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" />
        </div>
        <button className="btn min-h-[48px] w-full disabled:opacity-60" type="submit" disabled={sending} aria-busy={sending}>
          {sending ? "Sending…" : "Email me a sign-in link"}
        </button>
        {msg && <p role="alert" className="text-sm font-medium">{msg}</p>}
      </form>
    )}
  </>);
}
