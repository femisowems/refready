"use client";
import { useActionState } from "react";
import { nudgeReferee, type NudgeState } from "@/app/actions";
import { nudgeCooldownUntil, NUDGE_MAX } from "@/lib/nudge";

export default function NudgeButton({ refereeId, lastNudgeAt, nudgeCount = 0, full }: {
  refereeId: string; lastNudgeAt?: string | null; nudgeCount?: number; full?: boolean }) {
  const [state, action, pending] = useActionState<NudgeState, FormData>(
    nudgeReferee, { status: "idle", message: "" });
  const until = nudgeCooldownUntil(lastNudgeAt);
  const sent = state.status === "sent";
  const capped = nudgeCount >= NUDGE_MAX || state.status === "capped";
  const blocked = pending || sent || !!until || capped || state.status === "cooldown";
  const label = capped ? `Nudge limit reached (${NUDGE_MAX} of ${NUDGE_MAX}) — try activating your backup`
    : pending ? "Sending…"
    : sent ? "Nudge sent ✓"
    : until ? `Nudged — next ${until.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}`
    : "Send nudge";
  return (<form action={action} className={full ? "w-full sm:w-auto" : undefined}>
    <input type="hidden" name="refereeId" value={refereeId} />
    <button type="submit" disabled={blocked} aria-disabled={blocked}
      className={`btn-secondary !py-2 ${full ? "w-full sm:w-auto" : ""} ${sent ? "!bg-tint !text-teal-deep" : ""}`}>
      {pending && <span aria-hidden className="mr-2 inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent align-[-2px]" />}
      {label}</button>
    {state.message && state.status !== "sent" &&
      <p role="status" className="mt-1 text-sm text-muted">{state.message}</p>}
    {sent && <p role="status" className="mt-1 text-sm text-muted">{state.message}</p>}
  </form>);
}
