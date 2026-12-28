import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { redactResponseForCandidate } from "@/lib/privacy";
export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const packets = await db.packet.findMany({ where: { ownerId: user.id },
    include: { referees: { include: { response: true, consents: true, bookings: true } }, shareLinks: true, activities: true } });
  // Reference content is redacted unless the author opted public;
  // private feedback only in the self-request flow they knew about.
  const safePackets = packets.map((p) => ({ ...p,
    referees: p.referees.map((r) => ({ ...r, declineReason: null,
      response: redactResponseForCandidate(r.response, r.consents, p.kind) })) }));
  const payload = { exportedAt: new Date().toISOString(),
    note: "Reference answers/statements are included only where the author opted to make them public.",
    user: { email: user.email, name: user.name, timezone: user.timezone }, packets: safePackets };
  return new NextResponse(JSON.stringify(payload, null, 2), { headers: {
    "Content-Type": "application/json", "Content-Disposition": 'attachment; filename="refready-export.json"' } });
}
