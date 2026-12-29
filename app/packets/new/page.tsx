import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { Shell, AppNav } from "@/components/ui";
import { createPacket } from "@/app/actions";
import InfoTip from "@/components/InfoTip";
export const dynamic = "force-dynamic";
export default async function NewPacket() {
  const user = await currentUser(); if (!user) redirect("/login");
  return (<Shell nav={<AppNav />}><section className="mx-auto mt-6 max-w-xl">
    <h1 className="text-3xl font-bold">Create a packet</h1>
    <p className="mt-1 text-muted">One packet per employer and role. Consent is scoped to exactly this.</p>
    <form action={createPacket} className="card mt-6 space-y-4">
      <div><label className="label" htmlFor="employerName">Employer</label><input id="employerName" name="employerName" required className="input" placeholder="e.g. Northwind Health" autoComplete="organization" /></div>
      <div><label className="label" htmlFor="roleTitle">Role</label><input id="roleTitle" name="roleTitle" required className="input" placeholder="e.g. Senior Frontend Developer" /></div>
      <div className="grid gap-4 min-[430px]:grid-cols-2">
        <div><span className="flex items-center"><label className="label" htmlFor="requiredCount">References needed</label><InfoTip /></span>
        <select id="requiredCount" name="requiredCount" className="input" defaultValue="2"><option>1</option><option>2</option><option>3</option><option>4</option></select></div>
        <div><label className="label" htmlFor="deadline">Deadline (optional)</label><input id="deadline" name="deadline" type="date" className="input" /></div>
      </div>
      <button className="btn w-full" type="submit">Create packet</button>
    </form></section></Shell>);
}
