import Link from "next/link";
import { Shell, AppNav } from "@/components/ui";
import { createPacket } from "@/app/actions";
export default function SelfRequest() {
  return (<Shell nav={<AppNav />}><section className="mx-auto mt-6 max-w-xl">
    <h1 className="text-3xl font-bold">Ask a previous employer</h1>
    <p className="mt-1 text-muted">One request, two outputs: a shareable reference for your packet, plus private feedback only you can see. Private feedback never enters a packet unless they explicitly opt in.</p>
    <form action={createPacket} className="card mt-6 space-y-4">
      <input type="hidden" name="kind" value="self_request" />
      <div><label className="label" htmlFor="employerName">Previous employer</label><input id="employerName" name="employerName" required className="input" placeholder="e.g. BrightCart" autoComplete="organization" /></div>
      <div><label className="label" htmlFor="roleTitle">Your role there</label><input id="roleTitle" name="roleTitle" required className="input" placeholder="e.g. Frontend Developer" /></div>
      <input type="hidden" name="requiredCount" value="1" />
      <button className="btn w-full" type="submit">Create self-request packet</button>
      <p className="text-sm text-muted">Then add your former manager as a reference — their form includes the private-feedback section. Need to <Link className="inline-flex min-h-[44px] items-center text-teal underline" href="/login">sign in</Link> first?</p>
    </form></section></Shell>);
}
