import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import InfoTip from "@/components/InfoTip";
import { Shell, AppNav, Avatar } from "@/components/ui";
import Prefs from "@/components/Prefs";
import { updateProfile, deleteAccount, revokeConsent } from "@/app/actions";
export const dynamic = "force-dynamic";

function GroupCard({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <section className="card" aria-label={title}>
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="mt-0.5 text-sm text-muted">{note}</p>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default async function Settings() {
  const user = await currentUser(); if (!user) redirect("/login");
  const consents = await db.consent.findMany({ where: { referee: { packet: { ownerId: user.id } } },
    include: { referee: true }, orderBy: { grantedAt: "desc" }, take: 30 });
  return (<Shell nav={<AppNav />}><section className="mx-auto mt-6 max-w-2xl space-y-5">
    <div>
      <h1 className="text-3xl font-bold">Settings <InfoTip label="About settings" text="Profile, appearance, privacy, consent receipts, data export and account controls." /></h1>
      <p className="mt-1 text-muted">Account, accessibility, privacy, and your data — grouped in one place.</p>
    </div>

    <GroupCard title="Account" note="How you appear on packets and how you sign in.">
      <div className="flex flex-wrap items-center gap-3">
        <Avatar name={user.name ?? user.email} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-head font-bold">{user.name ?? "Your account"}</p>
          <p className="break-all text-sm text-muted">Signed in as {user.email}</p>
          <p className="text-sm text-muted">Sign-in by email link or Google — no password to manage.</p>
        </div>
        <form action="/api/auth/logout" method="post" className="w-full sm:w-auto">
          <button className="btn-secondary w-full !text-red-600 sm:w-auto" type="submit">Sign out</button>
        </form>
      </div>
      <form action={updateProfile} className="mt-5 space-y-4 border-t border-tint pt-5 dark:border-[#12333F]">
        <div><label className="label" htmlFor="name">Name</label><input id="name" name="name" className="input" defaultValue={user.name ?? ""} placeholder="e.g. Jordan Ellis" autoComplete="name" /></div>
        <div><label className="label" htmlFor="headline">Headline</label><input id="headline" name="headline" className="input" defaultValue={user.headline ?? ""} placeholder="e.g. Frontend Developer, Toronto" /></div>
        <div><label className="label" htmlFor="timezone">Timezone</label><input id="timezone" name="timezone" className="input" defaultValue={user.timezone} placeholder="e.g. America/Toronto" autoComplete="off" /></div>
        <button className="btn w-full sm:w-auto" type="submit">Save profile</button>
      </form>
    </GroupCard>

    <GroupCard title="Accessibility & appearance" note="Saved on this device and applied right away.">
      <Prefs />
    </GroupCard>

    <GroupCard title="Privacy" note="Consent from each of your references, scoped to an employer — revoke any of it here.">
      {consents.length === 0 ? (
        <p className="text-sm text-muted">No consent records yet. Consent from each of your references is recorded here with scope and date.</p>
      ) : (
        <ul className="divide-y divide-tint dark:divide-[#12333F]">
          {consents.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
              <div className="min-w-0 flex-1">
                <p className="break-words text-sm font-semibold">{c.referee.name} · {c.scope.replaceAll("_", " ")}</p>
                <p className="break-words text-sm text-muted">{c.employerName} · {c.grantedAt.toLocaleDateString("en-CA", { timeZone: "America/Toronto" })}</p>
              </div>
              <span className="pill">{c.revokedAt ? "Revoked" : c.granted ? "Granted" : "Not granted"}</span>
              {c.granted && !c.revokedAt && (
                <form action={revokeConsent}>
                  <input type="hidden" name="consentId" value={c.id} />
                  <button className="btn-secondary !min-h-[44px] !px-4 !py-2 text-sm !text-red-600" type="submit"
                    aria-label={`Revoke ${c.scope.replaceAll("_", " ")} consent from ${c.referee.name}`}>Revoke</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 rounded-xl bg-tint p-4 text-sm dark:bg-[#12333F]">
        Sharing is per packet: you choose each link&apos;s expiry (7, 14, or 30 days) when you create it, and you can
        revoke a live link anytime from that packet&apos;s page. <Link className="inline-flex min-h-[44px] items-center font-semibold text-teal underline" href="/dashboard">Open your packets</Link>
      </p>
    </GroupCard>

    <GroupCard title="Your data" note="Take everything RefReady holds about you with you.">
      <a href="/api/export" className="btn-secondary w-full sm:w-auto">Download JSON export</a>
      <p className="mt-2 flex flex-wrap items-center gap-x-2 text-sm text-muted">
        Read our <Link className="inline-flex min-h-[44px] items-center font-semibold text-teal underline" href="/privacy">Privacy</Link>
        <span aria-hidden>·</span>
        <Link className="inline-flex min-h-[44px] items-center font-semibold text-teal underline" href="/terms">Terms</Link>
      </p>
    </GroupCard>

    <details className="card group">
      <summary className="cursor-pointer list-none font-head font-bold text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 [&::-webkit-details-marker]:hidden">
        <span className="flex w-full items-center justify-between gap-3">Danger zone
          <span className="text-sm font-semibold text-muted group-open:hidden">Show advanced</span>
          <span className="hidden text-sm font-semibold text-muted group-open:inline">Hide</span>
        </span>
      </summary>
      <form action={deleteAccount} className="mt-4 space-y-3 border-t border-tint pt-4 dark:border-[#12333F]">
        <h2 className="font-bold text-red-600">Delete account</h2>
        <p className="text-sm text-muted">Permanently deletes your account, packets, references, and share links. Type DELETE to confirm.</p>
        <input name="confirm" className="input" placeholder="DELETE" aria-label="Type DELETE to confirm" />
        <button className="btn w-full !bg-red-600 sm:w-auto" type="submit">Delete my account</button>
      </form>
    </details>
  </section></Shell>);
}
