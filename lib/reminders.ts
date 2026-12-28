// Automatic reminder schedule: day 2, day 5, deadline-1. Quiet hours respected.
export function dueReminder(inviteSentAt: Date | null, deadline: Date | null,
  sent: string[], now = new Date()): string | null {
  if (!inviteSentAt) return null;
  const days = (now.getTime() - inviteSentAt.getTime()) / 86400000;
  if (deadline) {
    const until = (deadline.getTime() - now.getTime()) / 86400000;
    if (until <= 1 && until > -1 && !sent.includes("reminder_deadline")) return "reminder_deadline";
  }
  if (days >= 5 && !sent.includes("reminder_day5")) return "reminder_day5";
  if (days >= 2 && !sent.includes("reminder_day2")) return "reminder_day2";
  return null;
}
export function inQuietHours(timezone: string | null | undefined, now = new Date()): boolean {
  try {
    const hour = Number(new Intl.DateTimeFormat("en-CA", { hour: "numeric", hour12: false,
      timeZone: timezone || "America/Toronto" }).format(now));
    return hour < 8 || hour >= 21;
  } catch { return false; }
}
export function buildIcs(b: { startsAt: Date; durationMin: number; title: string; description: string }): string {
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const end = new Date(b.startsAt.getTime() + b.durationMin * 60000);
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//RefReady//EN", "BEGIN:VEVENT",
    `UID:${b.startsAt.getTime()}@refready`, `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(b.startsAt)}`, `DTEND:${fmt(end)}`,
    `SUMMARY:${b.title}`, `DESCRIPTION:${b.description.replaceAll("\n", "\\n")}`,
    "END:VEVENT", "END:VCALENDAR"].join("\r\n");
}
export function isStale(submittedAt: Date | null | undefined, now = new Date()): boolean {
  return !!submittedAt && now.getTime() - submittedAt.getTime() > 90 * 86400000;
}
