"use client";
import { useActionState } from "react";
import { nudgeReferee, activateBackup, type NudgeState } from "@/app/actions";
import { nudgeCooldownUntil, NUDGE_MAX } from "@/lib/nudge";

export default function NudgeButton({ refereeId, lastNudgeAt, nudgeCount = 0, backupRefereeId, full }: {
  refereeId: string; lastNudgeAt?: string | null; nudgeCount?: number;
  backupRefereeId?: string | null; full?: boolean }) {
  const [state, action, pending] = useActionState<NudgeState, FormData>(
    nudgeReferee, { status: "idle", message: "" });
  const until = nudgeCooldownUntil(lastNudgeAt);
  const sent = state.status === "sent";
  const capped = nudgeCount >= NUDGE_MAX || state.status === "capped";
  if (capped) return (<div className="flex flex-wrap items-center gap-2">
    <span className="text-sm text-muted">Nudge limit reached ({NUDGE_MAX} of {NUDGE_MAX})</span>
    {backupRefereeId && <form action={activateBackup}>
      <input type="hidden" name="refereeId" value={backupRefereeId} />
      <button className="btn-secondary !py-2" type="submit">Activate backup</button></form>}
  </div>);
  if (until && !sent) return (
    <span className="text-sm text-muted">
      Nudged — next {until.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
    </span>);
  return (<form action={action} className={full ? "w-full sm:w-auto" : undefined}>
    <input type="hidden" name="refereeId" value={refereeId} />
    <button type="submit" disabled={pending || sent} aria-disabled={pending || sent}
      className={`btn-secondary !py-2 ${full ? "w-full sm:w-auto" : ""} ${sent ? "!bg-tint !text-teal-deep" : ""}`}>
      {pending && <span aria-hidden className="mr-2 inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent align-[-2px]" />}
      {pending ? "Sending…" : sent ? "Nudge sent ✓" : "Send nudge"}</button>
    {state.message && <p role="status" className="mt-1 text-sm text-muted">{state.message}</p>}
  </form>);
}
