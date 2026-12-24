"use client";
import { useState } from "react";
import { Shell } from "@/components/ui";
export default function Login() {
  const [email, setEmail] = useState(""); const [msg, setMsg] = useState(""); const [devLink, setDevLink] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setMsg("Sending…"); setDevLink("");
    const res = await fetch("/api/auth/request", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setMsg(data.error ?? "Something went wrong. Try again."); return; }
    setMsg("Check your email for a sign-in link. It expires in 30 minutes.");
    if (data.devLink) setDevLink(data.devLink);
  }
  return (<Shell><section className="mx-auto mt-10 max-w-md">
    <h1 className="text-3xl font-bold">Sign in to RefReady</h1>
    <p className="mt-2 text-muted">Email magic link — no password to remember. Free while in beta.</p>
    <form onSubmit={submit} className="card mt-6 space-y-4">
      <div><label className="label" htmlFor="email">Email</label>
      <input id="email" type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" /></div>
      <button className="btn w-full" type="submit">Email me a sign-in link</button>
      {msg && <p role="status" className="text-sm text-muted">{msg}</p>}
      {devLink && <p className="rounded-xl bg-tint p-3 text-sm dark:bg-[#12333F]">Dev mode (email not configured): <a className="font-semibold text-teal underline" href={devLink}>open your magic link</a></p>}
    </form>
    <p className="mt-4 text-sm text-muted">Google sign-in is planned but not wired up yet — magic link is the supported path today.</p>
  </section></Shell>);
}
