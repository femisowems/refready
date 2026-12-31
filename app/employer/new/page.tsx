import { Shell } from "@/components/ui";
import EmployerRequestForm from "@/components/EmployerRequestForm";
import InfoTip from "@/components/InfoTip";
export default async function EmployerNew({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  return (<Shell footer="full"><section className="mx-auto mt-6 max-w-xl">
    <h1 className="text-3xl font-bold">Ask a candidate for references <InfoTip /></h1>
    <p className="mt-1 text-muted">One link. They share a ready bench in one tap or add references in about two minutes. You both see live progress.</p>
    <EmployerRequestForm kind="employer_asks" sent={sp.sent} candidate={sp.candidate} progress={sp.progress} />
  </section></Shell>);
}
