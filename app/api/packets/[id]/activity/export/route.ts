import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { csvCell } from "@/lib/identity";
import { activityType } from "@/lib/activity";
export const dynamic = "force-dynamic";
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const packet = await db.packet.findFirst({ where: { id, ownerId: user.id },
    include: { activities: { orderBy: { createdAt: "desc" }, take: 1000 } } });
  if (!packet) return NextResponse.json({ error: "not found" }, { status: 404 });
  const rows = [["at", "type", "message"].join(","),
    ...packet.activities.map((a) => [a.createdAt.toISOString(), activityType(a.message), a.message].map(csvCell).join(","))];
  return new NextResponse(rows.join("\n"), { headers: { "content-type": "text/csv",
    "content-disposition": "attachment; filename=refready-activity.csv" } });
}
