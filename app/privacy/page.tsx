import { Shell } from "@/components/ui";
export const metadata = { title: "Privacy — RefReady" };
export default function Privacy() {
  return (<Shell footer="full"><section className="mx-auto mt-10 max-w-2xl space-y-4">
    <h1 className="text-3xl font-bold">Privacy</h1>
    <p className="text-muted">RefReady is a free beta by StarterDev. This page says plainly what we collect and why.</p>
    <h2 className="text-xl font-bold">What we collect</h2>
    <p>Your email and name (from a magic link or Google sign-in — Google shares only your name, email, and profile basics you approve), the reference packets you create, contact details for your references that you enter, their responses given with their consent, and basic activity needed to show packet status.</p>
    <h2 className="text-xl font-bold">How it is used</h2>
    <p>Only to run RefReady: sign you in, send invites and reminders, and share a packet with an employer when you choose to. Consent is scoped per employer and role, share links expire and can be revoked, and a reference’s answers are never shown to the person they are about unless the author opts to make them public, and private feedback is never shared with employers unless they opt in. We do not sell personal data and RefReady is not a background check.</p>
    <h2 className="text-xl font-bold">Your control</h2>
    <p>You can export or delete your data from Settings at any time. Your references can decline, and consent can be withdrawn.</p>
    <h2 className="text-xl font-bold">Contact</h2>
    <p>Questions: <a className="inline-flex min-h-[44px] items-center break-all font-semibold text-teal underline" href="mailto:femi@starterdev.com">femi@starterdev.com</a> (StarterDev).</p>
  </section></Shell>);
}
