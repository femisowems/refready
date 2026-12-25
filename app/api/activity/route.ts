import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await currentUser().catch(() => null);
  if (!user) return NextResponse.json({ activities: [] }, { status: 401 });
  const activities = await db.activity.findMany({
    where: { packet: { ownerId: user.id } },
    orderBy: { createdAt: "desc" },
    take: 10,
    include: { packet: { select: { employerName: true } } },
  });
  return NextResponse.json({
    activities: activities.map((a) => ({
      id: a.id,
      message: a.message,
      createdAt: a.createdAt.toISOString(),
      packetId: a.packetId,
      employerName: a.packet.employerName,
    })),
  });
}
