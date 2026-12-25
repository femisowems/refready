import { Shell } from "@/components/ui";
export const metadata = { title: "Terms — RefReady" };
export default function Terms() {
  return (<Shell footer="full"><section className="mx-auto mt-10 max-w-2xl space-y-4">
    <h1 className="text-3xl font-bold">Terms</h1>
    <p className="text-muted">RefReady is a free beta by StarterDev. Using it means agreeing to the plain terms below.</p>
    <h2 className="text-xl font-bold">The service</h2>
    <p>RefReady helps candidates collect and share professional references with consent. It confirms contact, consent, and availability — not identity — and is not a background check, employment verification, or hiring decision.</p>
    <h2 className="text-xl font-bold">Your responsibilities</h2>
    <p>Only invite references who know you and expect to hear from us, enter accurate details, and do not misuse share links or impersonate anyone. Your references answer in their own words; employers make their own decisions.</p>
    <h2 className="text-xl font-bold">Beta</h2>
    <p>The beta is free and provided as-is; features may change and availability is not guaranteed. We may suspend misuse.</p>
    <h2 className="text-xl font-bold">Contact</h2>
    <p>Questions: <a className="inline-flex min-h-[44px] items-center break-all font-semibold text-teal underline" href="mailto:femi@starterdev.com">femi@starterdev.com</a> (StarterDev).</p>
  </section></Shell>);
}
