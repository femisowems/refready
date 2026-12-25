import Link from "next/link";
import { Shell } from "@/components/ui";
import Faq from "@/components/Faq";
import InfoTip from "@/components/InfoTip";

export const metadata = { title: "FAQ — RefReady" };

export default function FaqPage() {
  return (<Shell footer="full">
    <section className="relative overflow-hidden rounded-[2rem] bg-tint px-6 py-12 text-center dark:bg-[#0E2A35] sm:py-16">
      <div aria-hidden className="dot-grid pointer-events-none absolute inset-0" />
      <div aria-hidden className="pointer-events-none absolute -left-20 -top-20 h-56 w-56 rounded-full bg-[#CDE9F1] dark:bg-[#12333F]" />
      <div aria-hidden className="pointer-events-none absolute -bottom-24 -right-16 h-64 w-64 rounded-full bg-mint/25" />
      <div className="relative">
        <p className="pill">Free while in beta</p>
        <h1 className="mt-5 text-4xl font-extrabold sm:text-5xl">Questions, <span className="text-teal">answered</span></h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-muted">Consent first, no accounts for your references, honest status — here is how RefReady works.</p>
      </div>
    </section>

    <section className="mx-auto mt-12 max-w-3xl" aria-label="Frequently asked questions">
      <p className="mb-4 flex items-center font-head font-bold">What is a reference? <InfoTip /></p>
      <Faq />
    </section>

    <section className="mx-auto mt-14 max-w-3xl rounded-[2rem] bg-teal-deep p-8 text-center text-white sm:p-10" aria-label="Still have questions">
      <h2 className="text-2xl font-bold sm:text-3xl">Still have a question?</h2>
      <p className="mx-auto mt-3 max-w-md text-[#BFE6EF]">Email us and we will get back to you — typically within a few business days.</p>
      <Link href="/contact" className="btn mt-6 !bg-mint !text-teal-deep">Contact us</Link>
    </section>
  </Shell>);
}
