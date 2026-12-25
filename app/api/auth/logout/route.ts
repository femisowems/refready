import { NextResponse } from "next/server";
import { destroySession } from "@/lib/auth";
export async function POST(req: Request) {
  await destroySession();
  return NextResponse.redirect(new URL("/?signed_out=1", req.url), 303);
}
