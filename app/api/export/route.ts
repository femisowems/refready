import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const packets = await db.packet.findMany({ where: { ownerId: user.id },
    include: { referees: { include: { response: true, consents: true, bookings: true } }, shareLinks: true, activities: true } });
  const payload = { exportedAt: new Date().toISOString(), user: { email: user.email, name: user.name, timezone: user.timezone }, packets };
  return new NextResponse(JSON.stringify(payload, null, 2), { headers: {
    "Content-Type": "application/json", "Content-Disposition": 'attachment; filename="refready-export.json"' } });
}
