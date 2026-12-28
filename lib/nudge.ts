// Nudge cooldown: max 1 manual nudge per referee per 24h.
export const NUDGE_COOLDOWN_MS = 24 * 3600000;
export const NUDGE_MAX = 3; // manual + automatic share this cap
export function nudgeCooldownUntil(lastNudgeAt: Date | string | null | undefined,
  now = new Date()): Date | null {
  if (!lastNudgeAt) return null;
  const until = new Date(new Date(lastNudgeAt).getTime() + NUDGE_COOLDOWN_MS);
  return until > now ? until : null;
}
