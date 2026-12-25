import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Shell, AppNav } from "@/components/ui";
import Prefs from "@/components/Prefs";
import { updateProfile, deleteAccount } from "@/app/actions";
export const dynamic = "force-dynamic";
export default async function Settings() {
  const user = await currentUser(); if (!user) redirect("/login");
  const consents = await db.consent.findMany({ where: { referee: { packet: { ownerId: user.id } } },
    include: { referee: true }, orderBy: { grantedAt: "desc" }, take: 30 });
  return (<Shell nav={<AppNav active="settings" />}><section className="mx-auto mt-6 max-w-2xl space-y-6">
    <h1 className="text-3xl font-bold">Settings &amp; privacy</h1>
    <section className="card flex flex-wrap items-center justify-between gap-3">
      <div><p className="font-head font-bold">{user.name ?? "Your account"}</p>
      <p className="break-all text-sm text-muted">Signed in as {user.email}</p></div>
      <form action="/api/auth/logout" method="post"><button className="btn-secondary !text-red-600" type="submit">Sign out</button></form>
    </section>
    <form action={updateProfile} className="card space-y-4"><h2 className="font-bold">Profile</h2>
      <div><label className="label" htmlFor="name">Name</label><input id="name" name="name" className="input" defaultValue={user.name ?? ""} /></div>
      <div><label className="label" htmlFor="headline">Headline</label><input id="headline" name="headline" className="input" defaultValue={user.headline ?? ""} placeholder="Frontend Developer, Toronto" /></div>
      <div><label className="label" htmlFor="timezone">Timezone</label><input id="timezone" name="timezone" className="input" defaultValue={user.timezone} /></div>
      <button className="btn w-full sm:w-auto" type="submit">Save profile</button></form>
    <section className="card"><h2 className="font-bold">Accessibility &amp; appearance</h2><div className="mt-4"><Prefs /></div></section>
    <section className="card"><h2 className="font-bold">Consent receipts</h2>
      {consents.length === 0 ? <p className="mt-2 text-sm text-muted">No consent records yet. Every referee consent is recorded here with scope and date.</p> :
      <ul className="mt-3 space-y-2 text-sm">{consents.map((c) => (
        <li key={c.id} className="break-words">{c.referee.name} · {c.scope.replaceAll("_", " ")} · {c.employerName} · {c.granted ? "granted" : "not granted"} {c.grantedAt.toLocaleDateString()}{c.revokedAt ? " · revoked" : ""}</li>))}</ul>}</section>
    <section className="card"><h2 className="font-bold">Your data</h2>
      <p className="mt-1 text-sm text-muted">Export everything RefReady holds about you as JSON.</p>
      <a href="/api/export" className="btn-secondary mt-4 w-full sm:w-auto">Download JSON export</a>
      <p className="mt-4 text-sm text-muted">Read our <Link className="inline-flex min-h-[44px] items-center font-semibold text-teal underline" href="/privacy">Privacy</Link> and <Link className="inline-flex min-h-[44px] items-center font-semibold text-teal underline" href="/terms">Terms</Link>.</p></section>
    <details className="card group">
      <summary className="cursor-pointer list-none font-head font-bold text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 [&::-webkit-details-marker]:hidden">
        <span className="flex w-full items-center justify-between gap-3">Danger zone
          <span className="text-sm font-semibold text-muted group-open:hidden">Show advanced</span>
          <span className="hidden text-sm font-semibold text-muted group-open:inline">Hide</span>
        </span>
      </summary>
      <form action={deleteAccount} className="mt-4 space-y-3 border-t border-tint pt-4 dark:border-[#12333F]">
        <h2 className="font-bold text-red-600">Delete account</h2>
        <p className="text-sm text-muted">Permanently deletes your account, packets, referees, and share links. Type DELETE to confirm.</p>
        <input name="confirm" className="input" placeholder="DELETE" aria-label="Type DELETE to confirm" />
        <button className="btn w-full !bg-red-600 sm:w-auto" type="submit">Delete my account</button>
      </form>
    </details>
  </section></Shell>);
}
