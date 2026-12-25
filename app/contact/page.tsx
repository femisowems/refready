import Link from "next/link";
import { Shell } from "@/components/ui";

export const metadata = { title: "Contact — RefReady" };

export default function Contact() {
  return (<Shell footer="full">
    <section className="mx-auto mt-10 max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold sm:text-4xl">Contact us</h1>
        <p className="mt-3 text-muted">Questions, a stuck packet, or feedback on the beta — email is the fastest way to reach us.</p>
      </div>

      <section className="card !bg-tint !p-5 sm:!p-8 dark:!bg-[#102A33] sm:p-8" aria-label="Email us">
        <h2 className="text-lg font-bold">Email</h2>
        <p className="mt-2 text-muted">Write to StarterDev, the team behind RefReady:</p>
        <a href="mailto:femi@starterdev.com?subject=RefReady%20support"
          className="btn mt-5 w-full break-all sm:w-auto">femi@starterdev.com</a>
        <p className="mt-4 text-sm text-muted">RefReady is a small free beta, so replies are not instant — we read everything and typically respond within a few business days.</p>
      </section>

      <section className="card" aria-label="What to include">
        <h2 className="text-lg font-bold">What to include</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-muted">
          <li>The email address on your RefReady account</li>
          <li>Your packet or reference link, if the question is about a specific packet</li>
          <li>What you expected to happen, and what happened instead</li>
        </ul>
        <p className="mt-4 rounded-xl bg-tint p-4 text-sm dark:bg-[#12333F]">
          <strong>Never send passwords or sign-in codes.</strong> RefReady will never ask for them — sign-in links are single-use and expire in 30 minutes.
        </p>
      </section>

      <p className="text-sm text-muted">
        See also our <Link className="inline-flex min-h-[44px] items-center break-all font-semibold text-teal underline" href="/privacy">Privacy</Link> and{" "}
        <Link className="inline-flex min-h-[44px] items-center break-all font-semibold text-teal underline" href="/terms">Terms</Link>.
      </p>
    </section>
  </Shell>);
}
