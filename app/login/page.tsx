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
  return (<Shell><section className="mx-auto mt-10 max-w-md">
    <h1 className="text-3xl font-bold">Sign in to RefReady</h1>
    <p className="mt-2 text-muted">Google or email magic link — no password to remember. Free while in beta.</p>
    <LoginForm googleEnabled={isGoogleConfigured()} error={error} next={next} />
  </section></Shell>);
}
