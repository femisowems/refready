// Group consecutive duplicate activity messages (e.g. Nudge sent x8).
export interface ActivityLike { id: string; message: string; createdAt: Date | string }
export type GroupedActivity<T extends ActivityLike = ActivityLike> = T & { count: number };
export function groupActivities<T extends ActivityLike>(items: T[]): GroupedActivity<T>[] {
  const out: GroupedActivity<T>[] = [];
  for (const item of items) {
    const last = out[out.length - 1];
    if (last && last.message === item.message) last.count++;
    else out.push({ ...item, count: 1 });
  }
  return out;
}
export function activityType(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("nudge") || m.includes("reminder")) return "nudges";
  if (m.includes("consent")) return "consent";
  if (m.includes("share") || m.includes("viewed")) return "sharing";
  if (m.includes("archived") || m.includes("declined") || m.includes("withdrew")) return "status";
  if (m.includes("completed") || m.includes("updated") || m.includes("submitted")) return "responses";
  return "other";
}
