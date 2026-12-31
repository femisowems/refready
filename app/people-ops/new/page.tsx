import { Shell } from "@/components/ui";
import EmployerRequestForm from "@/components/EmployerRequestForm";
import InfoTip from "@/components/InfoTip";
export default async function PeopleOpsNew({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  return (<Shell footer="full"><section className="mx-auto mt-6 max-w-xl">
    <h1 className="text-3xl font-bold">People Ops: send on behalf of a new hire <InfoTip /></h1>
    <p className="mt-1 text-muted">Candidate consent is captured first, the candidate sees the same live status, and unreachable or bounced references are flagged early so a backup can be activated.</p>
    <EmployerRequestForm kind="people_ops" sent={sp.sent} candidate={sp.candidate} progress={sp.progress} />
  </section></Shell>);
}
