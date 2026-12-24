import { NextResponse } from "next/server";
import { db } from "@/lib/db";
export async function GET() {
  let database = "unknown";
  try { await db.$queryRaw`SELECT 1`; database = "ok"; } catch { database = "unavailable"; }
  return NextResponse.json({ ok: true, service: "refready", database, email: process.env.POSTMARK_SERVER_TOKEN ? "postmark" : "console" });
}
