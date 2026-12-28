import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { findToken } from "@/lib/tokens";
import { buildIcs } from "@/lib/reminders";
export const dynamic = "force-dynamic";
// Calendar .ics for the author's booked call (invite or edit token).
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const t = (await findToken(token, "referee_invite")) ?? (await findToken(token, "referee_edit"));
  if (!t?.refereeId || t.expired) return NextResponse.json({ error: "invalid" }, { status: 404 });
  const referee = await db.referee.findUnique({ where: { id: t.refereeId },
    include: { packet: { include: { owner: true } },
      bookings: { where: { status: "booked" }, orderBy: { startsAt: "asc" } } } });
  const booking = referee?.bookings[0];
  if (!referee || !booking) return NextResponse.json({ error: "no booking" }, { status: 404 });
  const ics = buildIcs({ startsAt: booking.startsAt, durationMin: booking.durationMin,
    title: booking.kind === "employer_call"
      ? `Reference call with ${referee.packet.employerName}`
      : `Fill-together reference call for ${referee.packet.owner.name ?? "candidate"}`,
    description: `RefReady reference call. Timezone: ${booking.timezone}.` });
  return new NextResponse(ics, { headers: { "content-type": "text/calendar",
    "content-disposition": "attachment; filename=refready-call.ics" } });
}
