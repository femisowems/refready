import { Shell } from "@/components/ui";
import { LoginForm } from "@/components/LoginForm";
import { isGoogleConfigured } from "@/lib/google";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { safeNext } from "@/lib/author-auth";

export const dynamic = "force-dynamic";

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const { error, next } = await searchParams;
  const user = await currentUser().catch(() => null);
  if (user) redirect(safeNext(next));
  return (<Shell footer="full">
    <section className="relative flex min-h-[62vh] items-center justify-center overflow-hidden rounded-[2rem] bg-tint px-4 py-10 dark:bg-[#0E2A35] sm:px-6 sm:py-14">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="dot-grid absolute inset-0" />
        <div className="absolute -left-20 -top-20 h-56 w-56 rounded-full bg-[#CDE9F1] dark:bg-[#12333F]" />
        <div className="absolute -bottom-24 -right-16 h-64 w-64 rounded-full bg-mint/25" />
        <div className="absolute -bottom-28 left-1/3 h-52 w-52 rounded-full bg-white/70 dark:bg-white/5" />
      </div>
      <div className="card relative w-full max-w-md !p-6 shadow-[0_12px_40px_rgba(8,63,79,0.14)] sm:!p-8">
        <p className="pill">Free while in beta — no card required</p>
        <h1 className="mt-4 text-3xl font-bold">Sign in to RefReady</h1>
        <p className="mt-2 text-muted">Google or email magic link — no password to remember.</p>
        <LoginForm googleEnabled={isGoogleConfigured()} error={error} next={next} />
        <p className="mt-6 text-sm text-muted">New here? Your account is created automatically when you sign in.</p>
        <p className="mt-3 border-t border-tint pt-4 text-sm font-medium text-teal-deep dark:border-[#12333F] dark:text-[#BFE6EF]">
          Consent-first · expiring links · not a background check
        </p>
      </div>
    </section>
  </Shell>);
}
